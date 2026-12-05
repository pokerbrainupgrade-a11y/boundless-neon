import type { SuppItem, SuppLog, SuppBlock, BlockRule } from '@/data/suppSchema';
import { BLOCK_ORDER } from '@/data/suppSchema';
import { rulesFor, MINERAL_LABEL } from '@/data/absorption';
import { daysBetween, TZ } from './time';

/* ---------------- schedule ---------------- */

/** Every-other-day items are on when the day count from their start date is even. */
export function onToday(item: SuppItem, date: string): boolean {
  if (!item.everyOtherDayFrom) return true;
  const d = daysBetween(item.everyOtherDayFrom, date);
  return ((d % 2) + 2) % 2 === 0;
}

export function isRequiredOn(item: SuppItem, date: string): boolean {
  return !item.optional && onToday(item, date);
}

/* ---------------- logs ---------------- */

export type LogMap = Map<string, SuppLog>;
export const logKey = (date: string, itemId: string) => `${date}|${itemId}`;

export function indexLogs(logs: SuppLog[]): LogMap {
  const m: LogMap = new Map();
  for (const l of logs) m.set(logKey(l.date, l.itemId), l);
  return m;
}

export function taken(logs: LogMap, date: string, id: string): boolean {
  return logs.get(logKey(date, id))?.taken === true;
}

export interface BlockProgress {
  block: SuppBlock;
  done: number;
  total: number;
  complete: boolean;
  required: SuppItem[];
  optional: SuppItem[];
  /** Every-other-day items resting today. */
  offToday: SuppItem[];
}

export function blockProgress(items: SuppItem[], logs: LogMap, date: string, block: SuppBlock): BlockProgress {
  const inBlock = items.filter((i) => i.block === block).sort((a, b) => a.order - b.order);
  const required: SuppItem[] = [];
  const optional: SuppItem[] = [];
  const offToday: SuppItem[] = [];
  for (const i of inBlock) {
    if (!onToday(i, date)) offToday.push(i);
    else if (i.optional) optional.push(i);
    else required.push(i);
  }
  const done = required.filter((i) => taken(logs, date, i.id)).length;
  return { block, done, total: required.length, complete: required.length > 0 && done >= required.length, required, optional, offToday };
}

export function dayProgress(items: SuppItem[], logs: LogMap, date: string): BlockProgress[] {
  return BLOCK_ORDER.map((b) => blockProgress(items, logs, date, b));
}

export function dayComplete(items: SuppItem[], logs: LogMap, date: string): boolean {
  const req = items.filter((i) => isRequiredOn(i, date));
  return req.length > 0 && req.every((i) => taken(logs, date, i.id));
}

/* ---------------- time ---------------- */

const hmFmt = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });
const clockFmt = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });

/** Minutes since midnight, Phoenix. */
export function phxMinutes(ms: number): number {
  const parts = hmFmt.formatToParts(new Date(ms));
  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? '0') % 24;
  const m = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  return h * 60 + m;
}

export function hmToMinutes(hm: string): number {
  const [h, m] = hm.split(':').map(Number) as [number, number];
  return h * 60 + m;
}

export function fmtClock(ms: number): string {
  return clockFmt.format(new Date(ms));
}

/** "2:30 PM" from "14:30". */
export function fmtHm(hm: string): string {
  const mins = hmToMinutes(hm);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** A block is due once its time has passed and its required items are not all logged. */
export function blockDue(rule: BlockRule, p: BlockProgress, nowMs: number): boolean {
  return !p.complete && p.total > 0 && phxMinutes(nowMs) >= hmToMinutes(rule.time);
}

/* ---------------- absorption spacing ---------------- */

export interface SpacingWarning {
  /** "iron|calcium": one warning per competing pair. */
  key: string;
  itemIds: string[];
  text: string;
}

function agoText(mins: number): string {
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  return `${Math.floor(mins / 60)} h ${mins % 60} min ago`;
}

/**
 * Warnings for logging `item` at `atMs`: other items taken today that carry a mineral competing
 * with one in `item`, closer than the rule's spacing. One warning per mineral pair. Display-only.
 */
export function spacingWarnings(item: SuppItem, items: SuppItem[], todaysLogs: SuppLog[], atMs: number): SpacingWarning[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  const groups = new Map<string, { mine: string; other: string; hours: number; names: string[]; ids: string[]; latest: number; nearest: number }>();
  for (const mine of item.contains) {
    for (const { other, rule } of rulesFor(mine)) {
      for (const l of todaysLogs) {
        if (!l.taken || !l.takenAt || l.itemId === item.id) continue;
        const o = byId.get(l.itemId);
        if (!o || !o.contains.includes(other)) continue;
        const t = Date.parse(l.takenAt);
        if (!isFinite(t)) continue;
        const gap = Math.abs(atMs - t);
        if (gap >= rule.hours * 3_600_000) continue;
        const key = `${mine}|${other}`;
        const g = groups.get(key) ?? { mine: MINERAL_LABEL[mine], other: MINERAL_LABEL[other].toLowerCase(), hours: rule.hours, names: [], ids: [], latest: t, nearest: gap };
        if (!g.ids.includes(o.id)) {
          g.ids.push(o.id);
          g.names.push(o.name);
        }
        g.latest = Math.max(g.latest, t);
        g.nearest = Math.min(g.nearest, gap);
        groups.set(key, g);
      }
    }
  }
  return [...groups.entries()].map(([key, g]) => ({
    key,
    itemIds: g.ids,
    text: `${g.mine} and ${g.other} compete: ${g.names.join(' and ')} ${g.names.length > 1 ? 'were' : 'was'} logged ${agoText(Math.round(g.nearest / 60_000))}. Aim for ${g.hours} h apart (clear at ${fmtClock(g.latest + g.hours * 3_600_000)}).`,
  }));
}
