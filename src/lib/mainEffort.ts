import { program, getDay, tabataMovements } from '@/data/program';
import type { SessionRef } from '@/data/schema';
import { resolveSession, overrideData, type PrenatalContext } from './prenatal';
import { tabataMoves } from './presets';

/**
 * The day's Main Effort for the Schedule card, worked out from the schedule (same rule as boundless-ops):
 * take the required sessions in the day's `main` slot, drop Foundation (it runs every day) and anything
 * optional, and join what is left with "+". If nothing is left, fall back to the lettered session in the
 * AM slot (the stamina day). Recovery-load days carry a "Recovery" prefix. The line is never blank.
 *
 * Prenatal-aware: each session is resolved through the active overrides first, so a removed session
 * shows its replacement (Sprints → Easy Aerobic) and a Tabata movement that is off-limits shows the
 * first allowed one, matching what the session screen will actually run.
 */

const FOUNDATION = 'B';
const OFF: PrenatalContext = { on: false, trimester: 'T1', week: null };

/** The Tabata movement that will actually run: the scheduled one, or the first allowed one in Prenatal Mode. */
function tabataMove(r: SessionRef, c: PrenatalContext): string | undefined {
  if (!r.variant) return undefined;
  const allowed = tabataMoves(c);
  return allowed.some((m) => m.id === r.variant) ? r.variant : allowed[0]?.id;
}

function tabataDetail(r: SessionRef, c: PrenatalContext): string | undefined {
  const id = tabataMove(r, c);
  return id ? tabataMovements[id]?.name : undefined;
}

function staminaDetail(r: SessionRef, c: PrenatalContext): string | undefined {
  if (c.on) {
    const d = overrideData('L', c);
    if (typeof d.defaultMinutes === 'number' && typeof d.maxMinutes === 'number') return `${d.defaultMinutes}–${d.maxMinutes} min`;
  }
  return r.note?.split(',')[0];
}

/** Display name and how the detail joins it. Anything not listed uses the session's short name and its note. */
const LABEL: Record<string, { label: string; sep: string; detail: (r: SessionRef, c: PrenatalContext) => string | undefined }> = {
  A: { label: 'Tabata', sep: ' · ', detail: tabataDetail },
  // Prenatal Mode never runs the explosive swaps, so the line drops that note.
  C: { label: '7-Minute Workout', sep: ' ', detail: (r, c) => (c.on ? r.note?.replace(/,\s*explosive swaps/, '') : r.note) },
  E: { label: 'Metabolic Mobility', sep: ' ', detail: () => undefined },
  F: { label: 'Super-Slow Strength', sep: ' · ', detail: (r) => r.note },
  G: { label: 'Sprints', sep: ' ', detail: () => undefined },
  H: { label: '5x4 VO2 max Intervals', sep: ' ', detail: () => undefined },
  K: { label: 'Yoga + Breath', sep: ' ', detail: (r) => r.note },
  L: { label: 'Stamina', sep: ' · ', detail: staminaDetail },
  easyAerobic: { label: 'Easy Aerobic', sep: ' · ', detail: () => '20 min' },
};

export interface MainEffortPart {
  /** Id of the session that actually runs (the replacement when prenatal removed the original). */
  id: string;
  variant?: string;
  text: string;
}

function describe(r: SessionRef, c: PrenatalContext): MainEffortPart | null {
  const res = resolveSession(r, c);
  if (!res) return null;
  const s = res.session;
  const spec = LABEL[s.id];
  const label = spec?.label ?? s.short ?? s.name;
  const detail = spec ? spec.detail(r, c) : res.replaced ? undefined : r.note;
  const sep = spec?.sep ?? ' · ';
  const variant = res.replaced ? undefined : s.id === 'A' ? tabataMove(r, c) : r.variant;
  return { id: s.id, variant, text: detail ? `${label}${sep}${detail}` : label };
}

/** The sessions that make up the day's Main Effort, in schedule order. */
export function mainEffortParts(n: number, c: PrenatalContext = OFF): MainEffortPart[] {
  const d = getDay(n);
  const real = (r: SessionRef) => r.id !== FOUNDATION && !r.optional;
  let refs = d.main.filter(real);
  if (refs.length === 0) refs = d.am.filter((r) => real(r) && !!program.sessions[r.id]?.letter);
  return refs.map((r) => describe(r, c)).filter((p): p is MainEffortPart => p !== null);
}

/** Recovery-load days carry a "Recovery" prefix on the line. */
export function isRecoveryDay(n: number): boolean {
  return getDay(n).load === 'Recovery';
}

/** One line for the Schedule card, e.g. "Tabata · Rower". Falls back to the day's load so it is never blank. */
export function mainEffort(n: number, c: PrenatalContext = OFF): string {
  const d = getDay(n);
  const text = mainEffortParts(n, c).map((p) => p.text).join(' + ');
  if (!text) return d.load;
  return isRecoveryDay(n) ? `Recovery · ${text}` : text;
}
