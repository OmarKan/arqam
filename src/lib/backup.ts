// Backups (Q28, Q30): a JSON file for full restore and an optional CSV export.
import { db, DB_NAME, getMeta, SCHEMA_VERSION, setMeta, MISTAKE_TYPES, type Memorization, type Revision } from './db';

export interface BackupFile {
  app: 'arqam';
  schema: number;
  exportedAt: string;
  memorizations: Memorization[];
  revisions: Revision[];
  settings: Record<string, unknown>;
}

const SETTINGS_KEYS = ['remind', 'importedAt', 'importCounts', 'mastery'];

const stamp = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export async function buildBackup(): Promise<BackupFile> {
  const [memorizations, revisions, meta] = await Promise.all([
    db.memorizations.toArray(),
    db.revisions.toArray(),
    db.meta.toArray(),
  ]);
  const settings: Record<string, unknown> = {};
  for (const m of meta) if (SETTINGS_KEYS.includes(m.key)) settings[m.key] = m.value;
  return { app: 'arqam', schema: SCHEMA_VERSION, exportedAt: new Date().toISOString(), memorizations, revisions, settings };
}

/** Hands a file to the iOS share sheet (Save to Files), or downloads it elsewhere. */
export async function saveFile(name: string, text: string, type: string): Promise<boolean> {
  const file = new File([text], name, { type });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file] });
      return true;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return true;
}

export async function exportJson(): Promise<boolean> {
  const data = await buildBackup();
  const ok = await saveFile(`arqam-backup-${stamp()}.json`, JSON.stringify(data), 'application/json');
  if (ok) await setMeta('lastBackupAt', Date.now());
  return ok;
}

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const iso = (ts: number) => {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** One row per page of every session, so the file reads well in a spreadsheet. */
export async function exportCsv(): Promise<boolean> {
  const [mems, revs] = await Promise.all([db.memorizations.orderBy('at').toArray(), db.revisions.orderBy('at').toArray()]);
  const rows: unknown[][] = [['type', 'date', 'session_start_page', 'session_end_page', 'session_seconds', 'page', 'page_seconds', ...MISTAKE_TYPES, 'imported']];
  for (const m of mems) rows.push(['memorization', iso(m.at), m.page, m.page, m.sec ?? '', m.page, m.sec ?? '', '', '', '', '', m.imported ? 1 : 0]);
  for (const r of revs)
    for (const p of r.pages)
      rows.push(['revision', iso(r.at), r.start, r.end, Math.round(r.sec), p.page, Math.round(p.sec), ...(p.mistakes ?? ['', '', '', '']), r.imported ? 1 : 0]);
  const text = '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\n');
  return saveFile(`arqam-${stamp()}.csv`, text, 'text/csv');
}

export function validateBackup(data: unknown): BackupFile {
  const d = data as BackupFile;
  if (!d || d.app !== 'arqam' || !Array.isArray(d.memorizations) || !Array.isArray(d.revisions)) {
    throw new Error('هذا الملف ليس نسخة احتياطية من أرقم.');
  }
  if (d.schema > SCHEMA_VERSION) throw new Error('هذه النسخة من إصدار أحدث من التطبيق. حدّث التطبيق أولًا.');
  return d;
}

/** Replaces every stored session with the backup's contents. */
export async function restoreBackup(d: BackupFile) {
  await db.transaction('rw', db.memorizations, db.revisions, db.meta, async () => {
    await Promise.all([db.memorizations.clear(), db.revisions.clear()]);
    await db.memorizations.bulkAdd(d.memorizations.map(({ id: _id, ...m }) => m));
    await db.revisions.bulkAdd(d.revisions.map(({ id: _id, ...r }) => r));
    for (const [key, value] of Object.entries(d.settings ?? {})) await db.meta.put({ key, value });
  });
}

/**
 * Before Dexie runs a schema upgrade, copy the stored data as it is into localStorage, so an
 * update can never lose data even if a migration fails. Runs on every start; it only writes
 * when the stored database is older than this build's schema.
 */
export async function snapshotBeforeMigration(): Promise<void> {
  const stored = await new Promise<IDBDatabase | null>((resolve) => {
    const req = indexedDB.open(DB_NAME);
    req.onupgradeneeded = () => {
      // No database yet: abort so we do not create an empty one at version 1.
      req.transaction?.abort();
      resolve(null);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
  if (!stored) return;
  // Dexie multiplies its version by 10 in the native database.
  const storedVersion = stored.version / 10;
  if (storedVersion >= SCHEMA_VERSION || stored.objectStoreNames.length === 0) {
    stored.close();
    return;
  }
  const names = Array.from(stored.objectStoreNames);
  const tx = stored.transaction(names, 'readonly');
  const dump: Record<string, unknown[]> = {};
  await Promise.all(
    names.map(
      (n) =>
        new Promise<void>((res) => {
          const r = tx.objectStore(n).getAll();
          r.onsuccess = () => { dump[n] = r.result; res(); };
          r.onerror = () => res();
        }),
    ),
  );
  stored.close();
  localStorage.setItem(`arqam.preMigration.v${storedVersion}`, JSON.stringify({ at: Date.now(), dump }));
}

export async function backupAgeDays(): Promise<number | null> {
  const last = await getMeta<number | null>('lastBackupAt', null);
  return last ? Math.floor((Date.now() - last) / 86400000) : null;
}
