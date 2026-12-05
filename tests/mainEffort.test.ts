import { describe, it, expect } from 'vitest';
import { mainEffort, mainEffortParts } from '@/lib/mainEffort';
import { getDay, program } from '@/data/program';
import type { PrenatalContext } from '@/lib/prenatal';

const PN: PrenatalContext = { on: true, trimester: 'T1', week: 10 };

/**
 * Failure this catches: the Schedule's Main Effort line drifting from the rule (required main-slot
 * sessions minus Foundation, joined with +; AM fallback; Recovery prefix), a blank line, or the line
 * naming a session Prenatal Mode would not actually run.
 */
describe('main effort line', () => {
  it('reads the week-1 plan with two super-slow days and two Tabatas', () => {
    expect(mainEffort(1)).toBe('Super-Slow Strength · push / pull / squat / hinge');
    expect(mainEffort(2)).toBe('7-Minute Workout ×2–3');
    expect(mainEffort(3)).toBe('Metabolic Mobility + Tabata · Kettlebell swings');
    expect(mainEffort(4)).toBe('Super-Slow Strength · push / pull / squat / hinge');
    expect(mainEffort(5)).toBe('Tabata · Rower');
    expect(mainEffort(6)).toBe('Sprints');
    expect(mainEffort(7)).toBe('Recovery · Yoga + Breath 45–60 min');
    expect(mainEffort(8)).toBe('Super-Slow Strength · push / pull / squat / hinge');
    expect(mainEffort(14)).toBe('Stamina · 2 h+');
  });

  it('is never blank and never names Foundation or an optional session, on all 14 days, either mode', () => {
    for (const c of [undefined, PN]) {
      for (let n = 1; n <= 14; n++) {
        const line = mainEffort(n, c);
        expect(line.trim().length, `day ${n}`).toBeGreaterThan(3);
        expect(line, `day ${n}`).not.toMatch(/Foundation|Hypoxic|Cold/);
        expect(mainEffortParts(n, c).length, `day ${n}`).toBeGreaterThan(0);
      }
    }
  });

  it('shows what Prenatal Mode actually runs', () => {
    expect(mainEffort(6, PN)).toBe('Easy Aerobic · 20 min');
    expect(mainEffort(12, PN)).toBe('Tabata · Bike'); // mountain climbers are off-limits; first allowed move
    expect(mainEffort(14, PN)).toBe('Stamina · 45–60 min');
    expect(mainEffort(9)).toBe('7-Minute Workout ×2–3, explosive swaps');
    expect(mainEffort(9, PN)).toBe('7-Minute Workout ×2–3');
    // the icon follows the swapped movement, not the scheduled one
    expect(mainEffortParts(3, PN).find((p) => p.id === 'A')?.variant).toBe('bike');
  });

  it('runs 2 Tabatas and 2 super-slow days a week, never on back-to-back days', () => {
    for (const w of [1, 2]) {
      const days = program.days.filter((d) => d.week === w);
      const has = (id: string) => days.filter((d) => d.main.some((r) => r.id === id)).map((d) => d.day);
      expect(has('A'), `W${w} Tabata`).toHaveLength(2);
      const f = has('F');
      expect(f, `W${w} super-slow`).toHaveLength(2);
      expect(f[1]! - f[0]!, `W${w} super-slow spacing`).toBeGreaterThanOrEqual(3);
    }
    expect(getDay(1).pm.every((r) => r.optional)).toBe(true);
  });
});
