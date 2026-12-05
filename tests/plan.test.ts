import { describe, it, expect, afterEach } from 'vitest';
import { getDay, setPlanLength, planLength, isTaperDay, planWeek, CYCLE_DAYS } from '@/data/program';
import { planLengthFor } from '@/lib/store';
import { monthsOf, weeksInMonth, defaultMonth, monthLabel } from '@/lib/planCalendar';
import { addDays } from '@/lib/time';

const START = '2026-11-28';
const DUE = '2027-05-10';
const dateOf = (n: number) => addDays(START, n - 1);

/**
 * Failures this catches: the plan not reaching the due date, Day 15+ not mapping back onto the
 * 14-day cycle, the taper landing on the wrong days or leaving a high-intensity session in place,
 * and the month tabs dropping or duplicating days.
 */
describe('pregnancy-length plan', () => {
  afterEach(() => setPlanLength(CYCLE_DAYS));

  it('runs from the season start to the due date, or one cycle without a due date', () => {
    expect(planLengthFor({ startDate: START, shift: 0 }, DUE)).toBe(164);
    expect(planLengthFor({ startDate: START, shift: 2 }, DUE)).toBe(162);
    expect(planLengthFor({ startDate: START, shift: 0 }, null)).toBe(14);
    expect(planLengthFor({ startDate: START, shift: 0 }, '2026-12-01')).toBe(14);
    expect(planLengthFor(null, DUE)).toBe(14);
  });

  it('repeats the 14-day cycle past day 14', () => {
    setPlanLength(164);
    expect(planLength.value).toBe(164);
    const d15 = getDay(15);
    expect(d15.n).toBe(15);
    expect([d15.week, d15.day]).toEqual([1, 1]);
    expect(d15.main.map((r) => r.id)).toEqual(getDay(1).main.map((r) => r.id));
    expect(getDay(30).main).toEqual(getDay(2).main);
    expect(() => getDay(0)).toThrow();
  });

  it('runs the last 28 days as a taper: no Tabata, sprints or intervals, no High days', () => {
    setPlanLength(164);
    // 28th-to-last day is 137 (week 20); the taper starts at week 20's first day, 134
    expect(isTaperDay(133)).toBe(false);
    expect(isTaperDay(134)).toBe(true);
    expect(isTaperDay(164)).toBe(true);
    for (let n = 134; n <= 164; n++) {
      const d = getDay(n);
      expect(d.load, `day ${n}`).not.toBe('High');
      expect(d.main.some((r) => ['A', 'G', 'H'].includes(r.id)), `day ${n}`).toBe(false);
    }
    // before the taper the cycle is untouched
    expect(getDay(129).main.some((r) => r.id === 'A')).toBe(true); // cycle day 3, week 19
    // strength stays in the taper
    expect(getDay(144).main.some((r) => r.id === 'F')).toBe(true); // cycle day 4
  });

  it('does not taper a single cycle', () => {
    expect(isTaperDay(14, 14)).toBe(false);
    expect(getDay(13).main.some((r) => r.id === 'H')).toBe(true);
  });

  it('splits the plan into month tabs with every day exactly once', () => {
    const months = monthsOf(164, dateOf);
    expect(months).toEqual(['2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05']);
    expect(monthLabel('2027-01', months)).toBe("Jan '27");
    expect(monthLabel('2027-02', months)).toBe('Feb');
    const all = months.flatMap((m) => weeksInMonth(164, dateOf, m).flatMap((w) => w.days));
    expect(all).toEqual(Array.from({ length: 164 }, (_, i) => i + 1));
    const dec = weeksInMonth(164, dateOf, '2026-12');
    expect(dec[0]).toEqual({ week: 1, days: [4, 5, 6, 7] });
    expect(dec[1]!.week).toBe(2);
    expect(planWeek(8)).toBe(2);
    expect(defaultMonth(months, '2026-12-05')).toBe('2026-12');
    expect(defaultMonth(months, '2026-10-01')).toBe('2026-11');
    expect(defaultMonth(months, '2027-08-01')).toBe('2027-05');
  });
});
