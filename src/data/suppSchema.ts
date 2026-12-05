import { z } from 'zod';

/**
 * Supplement list schema. The repo ships the schema and the generic absorption rules only;
 * the list itself (names, brands, doses) is personal health data and lives on the device
 * after a one-time seed import. Seed files (supp-seed*.json) are git-ignored.
 */

export const SuppBlock = z.enum(['breakfast', 'afternoon', 'dinner', 'bedtime']);
export type SuppBlock = z.infer<typeof SuppBlock>;
export const BLOCK_ORDER: SuppBlock[] = ['breakfast', 'afternoon', 'dinner', 'bedtime'];

export const Requirement = z.enum(['with-food', 'with-fat', 'empty-stomach', 'any']);
export type Requirement = z.infer<typeof Requirement>;

/** Minerals that compete for absorption. An item lists every one it contains (a prenatal lists several). */
export const Mineral = z.enum(['iron', 'calcium', 'magnesium', 'zinc']);
export type Mineral = z.infer<typeof Mineral>;

export const SuppItem = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  brand: z.string().optional(),
  /** Shown on the row, e.g. "3 capsules". */
  doseText: z.string(),
  block: SuppBlock,
  requirement: Requirement.default('any'),
  contains: z.array(Mineral).default([]),
  /** Set by a prescriber; shown as an Rx chip. */
  prescribed: z.boolean().default(false),
  /** As-needed: never counts toward a block's total. */
  optional: z.boolean().default(false),
  /** Every other day, counted from this date (on when the day count is even). */
  everyOtherDayFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  notes: z.string().optional(),
  order: z.number().int().default(0),
});
export type SuppItem = z.infer<typeof SuppItem>;

export const BlockRule = z.object({
  block: SuppBlock,
  label: z.string(),
  rule: z.string(),
  /** HH:MM, Phoenix. The block shows DUE once this time passes. */
  time: z.string().regex(/^\d{2}:\d{2}$/),
});
export type BlockRule = z.infer<typeof BlockRule>;

export const SuppSeed = z.object({
  kind: z.literal('boundless-neon-supp-seed'),
  seedVersion: z.literal(1),
  title: z.string(),
  notes: z.array(z.object({ title: z.string(), text: z.string() })).default([]),
  blocks: z.array(BlockRule).length(4),
  items: z.array(SuppItem).min(1),
});
export type SuppSeed = z.infer<typeof SuppSeed>;

export const SuppLogSchema = z.object({
  id: z.number().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  itemId: z.string(),
  taken: z.boolean(),
  takenAt: z.string().optional(),
});
export type SuppLog = z.infer<typeof SuppLogSchema>;

export const SuppMeta = z.object({ title: z.string(), notes: SuppSeed.shape.notes, blocks: SuppSeed.shape.blocks });
export type SuppMeta = z.infer<typeof SuppMeta>;

export function parseSuppSeed(text: string): { ok: true; data: SuppSeed } | { ok: false; error: string } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Not valid JSON.' };
  }
  const r = SuppSeed.safeParse(json);
  if (!r.success) return { ok: false, error: 'Not a supplement list: ' + r.error.issues.slice(0, 3).map((i) => `${i.path.join('.')} ${i.message}`).join('; ') };
  const ids = new Set<string>();
  for (const it of r.data.items) {
    if (ids.has(it.id)) return { ok: false, error: `Duplicate item id: ${it.id}` };
    ids.add(it.id);
  }
  const blocks = new Set(r.data.blocks.map((b) => b.block));
  if (blocks.size !== 4) return { ok: false, error: 'Each of the four blocks must appear once.' };
  return { ok: true, data: r.data };
}
