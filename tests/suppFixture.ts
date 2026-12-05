import type { SuppSeed } from '@/data/suppSchema';

/** Synthetic list (generic names only: the real list is personal and never committed). */
export const SEED: SuppSeed = {
  kind: 'boundless-neon-supp-seed',
  seedVersion: 1,
  title: 'Test list',
  notes: [{ title: 'Note', text: 'Test note.' }],
  blocks: [
    { block: 'breakfast', label: '01 · BREAKFAST', rule: 'With food.', time: '07:30' },
    { block: 'afternoon', label: '02 · AFTERNOON', rule: 'Iron alone.', time: '14:30' },
    { block: 'dinner', label: '03 · DINNER', rule: 'With dinner.', time: '18:30' },
    { block: 'bedtime', label: '04 · BEDTIME', rule: 'Before bed.', time: '21:30' },
  ],
  items: [
    { id: 'multi', name: 'Multi', doseText: '3 caps', block: 'breakfast', requirement: 'with-food', contains: ['iron', 'calcium', 'magnesium'], prescribed: false, optional: false, order: 1 },
    { id: 'fishoil', name: 'Fish oil', doseText: '2 gels', block: 'breakfast', requirement: 'with-fat', contains: [], prescribed: false, optional: false, order: 2 },
    { id: 'iron', name: 'Iron', doseText: '1 cap', block: 'afternoon', requirement: 'empty-stomach', contains: ['iron'], prescribed: true, optional: false, order: 1 },
    { id: 'calcium', name: 'Calcium', doseText: '1 cap', block: 'dinner', requirement: 'with-food', contains: ['calcium'], prescribed: false, optional: false, order: 1 },
    { id: 'mag', name: 'Magnesium', doseText: '1 cap', block: 'bedtime', requirement: 'any', contains: ['magnesium'], prescribed: false, optional: false, order: 1 },
  ],
};
