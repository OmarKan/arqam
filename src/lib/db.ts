import Dexie, { type EntityTable } from 'dexie';

/** The four mistake types, in the order used everywhere (buttons, storage, stats). */
export const MISTAKE_TYPES = ['نسيت الآية التالية', 'نسيت وسط الآية', 'كلمة خاطئة', 'آية خاطئة'] as const;
export const MISTAKE_SHORT = ['الآية التالية', 'وسط الآية', 'كلمة خاطئة', 'آية خاطئة'] as const;
export const MISTAKE_CHIP = ['تالية', 'وسط', 'كلمة', 'آية'] as const;
export type Mistakes = [number, number, number, number];

export interface Memorization {
  id?: number;
  page: number;
  /** When the page was completed (epoch ms); the memorization day comes from it (Q9, Q22). */
  at: number;
  /** Seconds the timer ran; null for imported rows without a time. */
  sec: number | null;
  imported?: boolean;
}

export interface RevisionPage {
  page: number;
  sec: number;
  /** null for imported sessions, which have no mistakes recorded (Q35). */
  mistakes: Mistakes | null;
}

export interface Revision {
  id?: number;
  start: number;
  end: number;
  /** When the session ended (epoch ms) (Q34). */
  at: number;
  /** Total seconds. For recorded sessions it equals the sum of page times. */
  sec: number;
  imported?: boolean;
  pages: RevisionPage[];
}

export interface Meta {
  key: string;
  value: unknown;
}

export const SCHEMA_VERSION = 1;
export const DB_NAME = 'arqam';

export class ArqamDB extends Dexie {
  memorizations!: EntityTable<Memorization, 'id'>;
  revisions!: EntityTable<Revision, 'id'>;
  meta!: EntityTable<Meta, 'key'>;

  constructor(name = DB_NAME) {
    super(name);
    // Every future change adds a new version() with an upgrade(), never edits this one.
    this.version(1).stores({
      memorizations: '++id, page, at',
      revisions: '++id, at, start, end',
      meta: 'key',
    });
  }
}

export const db = new ArqamDB();

export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  const row = await db.meta.get(key);
  return row ? (row.value as T) : fallback;
}

export function setMeta(key: string, value: unknown) {
  return db.meta.put({ key, value });
}

export const emptyMistakes = (): Mistakes => [0, 0, 0, 0];
