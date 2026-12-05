import { signal } from '@preact/signals';
import raw from './program.json';
import type { SessionRef } from './schema';
import { Program as ProgramSchema, type Program, type Session, type Day, type FoundationExercise } from './schema';

export const program: Program = ProgramSchema.parse(raw);

export function getSession(id: string): Session {
  const s = program.sessions[id];
  if (!s) throw new Error(`Unknown session ${id}`);
  return s;
}

/** The program is a 14-day cycle; a plan repeats it from the season start to the due date. */
export const CYCLE_DAYS = 14;
/** The last 28 days of a pregnancy plan run lighter. */
export const TAPER_DAYS = 28;
/** High-intensity sessions that become easy aerobic work in the taper. */
const TAPER_SWAP = new Set(['A', 'G', 'H']);

/**
 * Plan length in days. 14 (one cycle) until a due date is set; then the season runs to the due date.
 * Set by the store from the season start and the due date; a signal so screens follow it.
 */
export const planLength = signal(CYCLE_DAYS);

export function setPlanLength(days: number): void {
  const n = Math.max(CYCLE_DAYS, Math.floor(days));
  if (n !== planLength.peek()) planLength.value = n;
}

/** First day of the taper: the start of the plan week holding the 28th-to-last day, so whole weeks taper. */
export function taperStart(len = planLength.value): number {
  return (Math.ceil((len - TAPER_DAYS + 1) / 7) - 1) * 7 + 1;
}

/** Day n is in the taper (the last 4 weeks, rounded out to whole plan weeks) of a plan longer than six weeks. */
export function isTaperDay(n: number, len = planLength.value): boolean {
  return len > 42 && n >= taperStart(len);
}

/** 1-based week of the plan (calendar-style: days 1–7 are week 1). */
export function planWeek(n: number): number {
  return Math.ceil(n / 7);
}

function taper(d: Day, n: number): Day {
  const swap = (r: SessionRef): SessionRef => (TAPER_SWAP.has(r.id) ? { id: 'easyAerobic', note: 'taper' } : r);
  const swapped = d.main.some((r) => TAPER_SWAP.has(r.id));
  return {
    ...d,
    n,
    load: d.load === 'High' ? 'Moderate' : d.load,
    main: d.main.map(swap),
    timeEstimate: swapped ? '35–50 min' : d.timeEstimate,
  };
}

/**
 * Program day n of the plan: the cycle day it maps to (Day 15 = cycle Day 1), with the taper applied
 * in the last 28 days. `week` and `day` stay cycle values (week 1 | 2), which the session screens use.
 */
export function getDay(n: number): Day {
  if (!Number.isInteger(n) || n < 1) throw new Error(`Unknown day ${n}`);
  const base = program.days[(n - 1) % CYCLE_DAYS];
  if (!base) throw new Error(`Unknown day ${n}`);
  const d = n === base.n ? base : { ...base, n };
  return isTaperDay(n) ? taper(d, n) : d;
}

export const foundationExercises: Record<string, FoundationExercise> = Object.fromEntries(
  [...program.foundation.seqA, ...program.foundation.seqB].map((e) => [e.id, e]),
);

export function foundationSequence(seq: 'A' | 'B' | 'applied'): FoundationExercise[] {
  if (seq === 'A') return program.foundation.seqA;
  if (seq === 'B') return program.foundation.seqB;
  return [];
}

export const sevenMinuteMoves = Object.fromEntries(
  [
    ...program.sevenMinute.map((m) => [m.id, { id: m.id, name: m.name, cue: m.cue, drawingId: m.drawingId, isometric: !!m.isometric }]),
    ...program.sevenMinute.filter((m) => m.w2Swap).map((m) => [m.w2Swap!.id, { ...m.w2Swap!, isometric: false }]),
    ...program.sevenMinutePrenatal.map((m) => [m.id, { ...m, isometric: m.id.includes('lank') }]),
  ] as [string, { id: string; name: string; cue: string; drawingId: string; isometric: boolean }][],
);

export const tabataMovements = Object.fromEntries(program.tabataMovements.map((m) => [m.id, m]));

/** All ids an override may target. */
export function allTargetIds(): Set<string> {
  const ids = new Set<string>();
  Object.keys(program.sessions).forEach((k) => ids.add(k));
  Object.keys(foundationExercises).forEach((k) => ids.add(k));
  program.sevenMinute.forEach((m) => ids.add(m.id));
  program.rules.standingProtocols.forEach((r) => ids.add(r.id));
  program.rules.phoenixAdjustments.forEach((r) => ids.add(r.id));
  program.rules.executionRules.forEach((r) => ids.add(r.id));
  program.habits.forEach((h) => ids.add(h.id));
  return ids;
}

/** Every drawing id referenced by the program. */
export function allDrawingIds(): string[] {
  const ids = new Set<string>();
  Object.values(program.sessions).forEach((s) => ids.add(s.drawingId));
  [...program.foundation.seqA, ...program.foundation.seqB].forEach((e) => {
    ids.add(e.drawingId);
    e.frames?.forEach((f) => ids.add(f));
  });
  program.mobilityStations.forEach((s) => ids.add(s.rollDrawingId));
  program.sevenMinute.forEach((m) => {
    ids.add(m.drawingId);
    if (m.w2Swap) ids.add(m.w2Swap.drawingId);
  });
  program.sevenMinutePrenatal.forEach((m) => ids.add(m.drawingId));
  program.superSlowPatterns.forEach((p) => ids.add(p.drawingId));
  program.tabataMovements.forEach((m) => ids.add(m.drawingId));
  for (const o of program.prenatal.overrides) {
    const d = o.data as Record<string, unknown> | undefined;
    if (!d) continue;
    if (d.drawings) Object.values(d.drawings as Record<string, string>).forEach((v) => ids.add(v));
    if (d.movementSwaps) Object.values(d.movementSwaps as Record<string, { drawingId: string }>).forEach((v) => ids.add(v.drawingId));
  }
  return [...ids].sort();
}
