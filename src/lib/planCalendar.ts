import { planWeek } from '@/data/program';

/** Month keys ("2026-12") covered by plan days 1..len, in order. */
export function monthsOf(len: number, dateOf: (n: number) => string | null): string[] {
  const out: string[] = [];
  for (let n = 1; n <= len; n++) {
    const d = dateOf(n);
    if (!d) continue;
    const m = d.slice(0, 7);
    if (out[out.length - 1] !== m) out.push(m);
  }
  return out;
}

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Tab label: "Dec", or "Jan '27" when the plan crosses into a new year. */
export function monthLabel(m: string, all: string[]): string {
  const [y, mo] = m.split('-').map(Number) as [number, number];
  const firstYear = Number(all[0]?.slice(0, 4));
  return y !== firstYear && mo === 1 ? `${SHORT[mo - 1]} '${String(y).slice(2)}` : SHORT[mo - 1]!;
}

export function monthName(m: string): string {
  const [y, mo] = m.split('-').map(Number) as [number, number];
  return `${LONG[mo - 1]} ${y}`;
}

/** The month to open on: today's if the plan covers it, else the nearest end. */
export function defaultMonth(months: string[], today: string): string {
  const t = today.slice(0, 7);
  if (months.includes(t)) return t;
  return t < months[0]! ? months[0]! : months[months.length - 1]!;
}

/** Plan days whose date falls in month `m`, grouped by plan week. */
export function weeksInMonth(len: number, dateOf: (n: number) => string | null, m: string): { week: number; days: number[] }[] {
  const out: { week: number; days: number[] }[] = [];
  for (let n = 1; n <= len; n++) {
    if (dateOf(n)?.slice(0, 7) !== m) continue;
    const w = planWeek(n);
    const last = out[out.length - 1];
    if (last && last.week === w) last.days.push(n);
    else out.push({ week: w, days: [n] });
  }
  return out;
}
