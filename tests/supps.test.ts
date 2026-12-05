import { describe, it, expect } from 'vitest';
import { parseSuppSeed, type SuppLog } from '@/data/suppSchema';
import { blockProgress, dayComplete, indexLogs, onToday, spacingWarnings, blockDue, fmtHm } from '@/lib/supps';
import { SEED } from './suppFixture';

const D = '2026-12-05';
/** 2026-12-05 at hh:mm Phoenix (UTC-7) as epoch ms. */
const at = (hm: string) => Date.parse(`${D}T${hm}:00-07:00`);
const log = (itemId: string, hm: string): SuppLog => ({ date: D, itemId, taken: true, takenAt: new Date(at(hm)).toISOString() });
const item = (id: string) => SEED.items.find((i) => i.id === id)!;

/**
 * Failures this catches: a seed that should be rejected getting in, block totals drifting,
 * every-other-day landing on the wrong days, and the absorption warnings firing too early,
 * too late, on the wrong pairs, or on an item against itself.
 */
describe('supplement seed', () => {
  it('accepts a valid list and rejects duplicates and broken JSON', () => {
    expect(parseSuppSeed(JSON.stringify(SEED)).ok).toBe(true);
    expect(parseSuppSeed('{').ok).toBe(false);
    const dup = { ...SEED, items: [...SEED.items, SEED.items[0]] };
    const r = parseSuppSeed(JSON.stringify(dup));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/Duplicate/);
    const missingBlock = { ...SEED, blocks: [SEED.blocks[0], SEED.blocks[0], SEED.blocks[1], SEED.blocks[2]] };
    expect(parseSuppSeed(JSON.stringify(missingBlock)).ok).toBe(false);
  });
});

describe('progress', () => {
  it('counts a block and the day', () => {
    const logs = indexLogs([log('multi', '07:40')]);
    const p = blockProgress(SEED.items, logs, D, 'breakfast');
    expect([p.done, p.total, p.complete]).toEqual([1, 2, false]);
    expect(dayComplete(SEED.items, logs, D)).toBe(false);
    const all = indexLogs(SEED.items.map((i) => log(i.id, '07:40')));
    expect(dayComplete(SEED.items, all, D)).toBe(true);
  });

  it('every other day rests on odd days and drops out of the total', () => {
    const eod = { ...item('iron'), everyOtherDayFrom: D };
    expect(onToday(eod, D)).toBe(true);
    expect(onToday(eod, '2026-12-06')).toBe(false);
    expect(onToday(eod, '2026-12-07')).toBe(true);
    expect(onToday(eod, '2026-12-04')).toBe(false);
    const items = SEED.items.map((i) => (i.id === 'iron' ? eod : i));
    const p = blockProgress(items, indexLogs([]), '2026-12-06', 'afternoon');
    expect(p.total).toBe(0);
    expect(p.offToday.map((i) => i.id)).toEqual(['iron']);
  });

  it('a block is due once its time passes and it is still open', () => {
    const rule = SEED.blocks[1]!;
    const p = blockProgress(SEED.items, indexLogs([]), D, 'afternoon');
    expect(blockDue(rule, p, at('14:29'))).toBe(false);
    expect(blockDue(rule, p, at('14:31'))).toBe(true);
    expect(fmtHm('14:30')).toBe('2:30 PM');
    expect(fmtHm('07:05')).toBe('7:05 AM');
  });
});

describe('absorption spacing', () => {
  it('warns when iron follows calcium inside 3 h, and clears after', () => {
    const w = spacingWarnings(item('iron'), SEED.items, [log('calcium', '13:00')], at('14:30'));
    expect(w).toHaveLength(1);
    expect(w[0]!.text).toMatch(/^Iron and calcium compete: Calcium was logged 1 h 30 min ago\. Aim for 3 h apart \(clear at 4:00\s?PM\)\.$/);
    expect(spacingWarnings(item('iron'), SEED.items, [log('calcium', '11:00')], at('14:30'))).toHaveLength(0);
  });

  it('warns in the other direction too (calcium soon after iron)', () => {
    const w = spacingWarnings(item('calcium'), SEED.items, [log('iron', '14:30')], at('16:00'));
    expect(w.map((x) => x.itemIds)).toEqual([['iron']]);
    expect(w[0]!.text).toMatch(/^Calcium and iron compete/);
    expect(spacingWarnings(item('calcium'), SEED.items, [log('iron', '14:30')], at('18:30'))).toHaveLength(0);
  });

  it('uses the 2 h magnesium rule and catches minerals inside a multi', () => {
    expect(spacingWarnings(item('mag'), SEED.items, [log('iron', '14:30')], at('16:00'))).toHaveLength(1);
    expect(spacingWarnings(item('mag'), SEED.items, [log('iron', '14:30')], at('16:31'))).toHaveLength(0);
    // the multi carries calcium + magnesium, so iron right after breakfast warns once per pair
    const w = spacingWarnings(item('iron'), SEED.items, [log('multi', '07:30')], at('08:00'));
    expect(w.map((x) => x.key)).toEqual(['iron|calcium', 'iron|magnesium']);
  });

  it('groups items per pair and says "just now" under a minute', () => {
    const w = spacingWarnings(item('iron'), SEED.items, [log('multi', '14:30'), log('calcium', '14:30')], at('14:30'));
    const ca = w.find((x) => x.key === 'iron|calcium')!;
    expect(ca.itemIds).toEqual(['multi', 'calcium']);
    expect(ca.text).toMatch(/Multi and Calcium were logged just now\. Aim for 3 h apart \(clear at 5:30\s?PM\)/);
  });

  it('stays quiet on the planned schedule and never warns an item against itself or a non-mineral', () => {
    const day = [log('multi', '07:30'), log('fishoil', '07:30'), log('iron', '14:30'), log('calcium', '18:30')];
    expect(spacingWarnings(item('iron'), SEED.items, day.slice(0, 2), at('14:30'))).toHaveLength(0);
    expect(spacingWarnings(item('calcium'), SEED.items, day.slice(0, 3), at('18:30'))).toHaveLength(0);
    expect(spacingWarnings(item('mag'), SEED.items, day, at('21:30'))).toHaveLength(0);
    expect(spacingWarnings(item('fishoil'), SEED.items, [log('iron', '07:30')], at('07:35'))).toHaveLength(0);
    expect(spacingWarnings(item('iron'), SEED.items, [log('iron', '07:30')], at('07:35'))).toHaveLength(0);
  });
});
