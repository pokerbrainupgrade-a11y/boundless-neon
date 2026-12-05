import Dexie, { type EntityTable } from 'dexie';
import type { SuppItem, SuppLog } from '@/data/suppSchema';

export interface Block {
  id?: number;
  /** Season number, 1-based. */
  n: number;
  startDate: string; // YYYY-MM-DD (Phoenix)
  /** Days the remaining schedule has been shifted (missed days). */
  shift: number;
  prenatal: boolean;
  createdAt: string;
  endedAt?: string;
}

export interface HR {
  avg: number;
  max: number;
}

export type Slot = 'am' | 'main' | 'pm' | 'habit';

export interface SessionLog {
  id?: number;
  blockId: number;
  dayN: number; // 1..14
  week: 1 | 2;
  day: number; // 1..7
  slot: Slot;
  sessionId: string;
  /** Session actually run (replacement id in Prenatal Mode). */
  ranSessionId: string;
  variant?: string;
  startedAt: string; // ISO
  endedAt: string; // ISO
  rpe?: number;
  notes?: string;
  hr?: HR;
  prenatal: boolean;
  trimester?: 'T1' | 'T2' | 'T3';
  completed: boolean;
  /** Preset-specific data (rounds, lifts, minutes, etc.). */
  data: Record<string, unknown>;
}

export interface HabitLog {
  id?: number;
  blockId: number;
  date: string; // YYYY-MM-DD
  habitId: string;
  done: boolean;
}

export interface Vital {
  id?: number;
  date: string; // YYYY-MM-DD
  restingHr?: number;
  hrv?: number;
}

export interface KV {
  key: string;
  value: unknown;
}

export class BoundlessDB extends Dexie {
  blocks!: EntityTable<Block, 'id'>;
  logs!: EntityTable<SessionLog, 'id'>;
  habits!: EntityTable<HabitLog, 'id'>;
  vitals!: EntityTable<Vital, 'id'>;
  kv!: EntityTable<KV, 'key'>;
  /** Supplement list and per-day check-offs. */
  suppItems!: EntityTable<SuppItem, 'id'>;
  suppLogs!: EntityTable<SuppLog, 'id'>;

  constructor(name = 'boundless-neon') {
    super(name);
    this.version(1).stores({
      blocks: '++id, n, startDate',
      logs: '++id, blockId, dayN, sessionId, startedAt, [blockId+dayN], [blockId+sessionId]',
      habits: '++id, blockId, date, habitId, [blockId+date], [date+habitId]',
      vitals: '++id, &date',
      kv: '&key',
    });
    this.version(2).stores({
      suppItems: '&id, block, order',
      suppLogs: '++id, date, itemId, &[date+itemId]',
    });
  }
}

export const db = new BoundlessDB();

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    /* ignore */
  }
  return false;
}

export async function isPersisted(): Promise<boolean> {
  try {
    return (await navigator.storage?.persisted?.()) ?? false;
  } catch {
    return false;
  }
}

export async function recordCounts(d: BoundlessDB = db): Promise<{ blocks: number; logs: number; habits: number; vitals: number }> {
  const [blocks, logs, habits, vitals] = await Promise.all([d.blocks.count(), d.logs.count(), d.habits.count(), d.vitals.count()]);
  return { blocks, logs, habits, vitals };
}
