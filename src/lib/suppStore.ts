import { signal, computed } from '@preact/signals';
import { db } from './db';
import { todayYmd } from './store';
import { indexLogs, spacingWarnings, type SpacingWarning } from './supps';
import { SuppMeta, type SuppItem, type SuppLog, type SuppSeed } from '@/data/suppSchema';
import { addDays } from './time';

export const suppItems = signal<SuppItem[]>([]);
export const suppLogs = signal<SuppLog[]>([]);
export const suppMeta = signal<SuppMeta | null>(null);
export const suppLogIndex = computed(() => indexLogs(suppLogs.value));

const META_KEY = 'suppMeta';
/** Logs kept in memory: the last 60 days is plenty for the screen. */
const WINDOW_DAYS = 60;

export async function reloadSupps(): Promise<void> {
  const since = addDays(todayYmd.value, -WINDOW_DAYS);
  const [items, logs, meta] = await Promise.all([
    db.suppItems.toArray(),
    db.suppLogs.where('date').aboveOrEqual(since).toArray(),
    db.kv.get(META_KEY),
  ]);
  suppItems.value = items.sort((a, b) => a.order - b.order);
  suppLogs.value = logs;
  const m = SuppMeta.safeParse(meta?.value);
  suppMeta.value = m.success ? m.data : null;
}

/** Replace the list with an imported seed. Past check-offs are kept. */
export async function importSuppSeed(seed: SuppSeed): Promise<void> {
  await db.transaction('rw', [db.suppItems, db.kv], async () => {
    await db.suppItems.clear();
    await db.suppItems.bulkAdd(seed.items);
    await db.kv.put({ key: META_KEY, value: { title: seed.title, notes: seed.notes, blocks: seed.blocks } });
  });
  await reloadSupps();
}

/** Check or uncheck an item for a date. Returns spacing warnings when checking on. */
export async function toggleSupp(item: SuppItem, date = todayYmd.value, nowMs = Date.now()): Promise<SpacingWarning[]> {
  const existing = await db.suppLogs.where('[date+itemId]').equals([date, item.id]).first();
  if (existing?.taken) {
    await db.suppLogs.delete(existing.id!);
    await reloadSupps();
    return [];
  }
  const today = suppLogs.value.filter((l) => l.date === date);
  const warnings = spacingWarnings(item, suppItems.value, today, nowMs);
  const row: SuppLog = { date, itemId: item.id, taken: true, takenAt: new Date(nowMs).toISOString() };
  if (existing) await db.suppLogs.update(existing.id!, row);
  else await db.suppLogs.add(row);
  await reloadSupps();
  return warnings;
}

/** Turn every-other-day on (starting today) or off for an item. */
export async function setEveryOtherDay(item: SuppItem, on: boolean, from = todayYmd.value): Promise<void> {
  const next: SuppItem = { ...item };
  if (on) next.everyOtherDayFrom = from;
  else delete next.everyOtherDayFrom;
  await db.suppItems.put(next);
  await reloadSupps();
}
