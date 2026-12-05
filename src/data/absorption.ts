import type { Mineral } from './suppSchema';

/**
 * Reference rules (stable, not per-user): mineral pairs that compete for absorption and how far
 * apart to take them. General guidance, display-only: the app warns, it never blocks a dose.
 * Calcium–iron 3 h matches the spacing printed on the Momentous Calcium label.
 */
export interface SpacingRule {
  a: Mineral;
  b: Mineral;
  hours: number;
  why: string;
}

export const SPACING_RULES: SpacingRule[] = [
  { a: 'iron', b: 'calcium', hours: 3, why: 'Calcium blocks iron absorption.' },
  { a: 'iron', b: 'magnesium', hours: 2, why: 'Magnesium lowers iron absorption.' },
  { a: 'iron', b: 'zinc', hours: 2, why: 'Zinc and iron compete for the same uptake route.' },
];

export const MINERAL_LABEL: Record<Mineral, string> = { iron: 'Iron', calcium: 'Calcium', magnesium: 'Magnesium', zinc: 'Zinc' };

/** Shown with any iron item. Foods and drinks can't be logged, so this is a reminder, not a check. */
export const IRON_FOOD_NOTE = 'Iron absorbs best with water and a vitamin C food (orange, berries). Keep coffee, tea and dairy out of the window from 1 h before to 2 h after.';

export function rulesFor(m: Mineral): { other: Mineral; rule: SpacingRule }[] {
  const out: { other: Mineral; rule: SpacingRule }[] = [];
  for (const r of SPACING_RULES) {
    if (r.a === m) out.push({ other: r.b, rule: r });
    else if (r.b === m) out.push({ other: r.a, rule: r });
  }
  return out;
}
