// One-time import of the Google Sheet's two tabs, exported as CSV (Q4, Q31 to Q36, Q40).
import type { Memorization, Revision } from './db';
import { parseDur } from './format';

export interface ImportResult {
  memorizations: Memorization[];
  revisions: Revision[];
  /** Rows changed or skipped, for the confirmation screen. */
  notes: string[];
}

export type SheetKind = 'memorization' | 'revision';

/** Minimal CSV parser: commas, double-quoted fields, CRLF or LF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const s = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/** Which tab a CSV comes from, by its header row. */
export function detectSheet(text: string): SheetKind | null {
  const head = (parseCsv(text)[0] ?? []).map((h) => h.trim().toLowerCase());
  if (head.includes('reached page')) return 'memorization';
  if (head.includes('start page') && head.includes('end page')) return 'revision';
  return null;
}

/** d/m/yy (day first, as the sheet writes dates) to [year, month, day]. */
function parseDmy(text: string): [number, number, number] | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(text.trim());
  if (!m) return null;
  const y = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
  return [y, Number(m[2]), Number(m[1])];
}

/** "26/5/26 02:26PM" to a local timestamp. */
function parseDateTime(text: string): number | null {
  const m = /^(\S+)\s+(\d{1,2}):(\d{2})\s*([AP]M)$/i.exec(text.trim());
  if (!m) return null;
  const d = parseDmy(m[1]);
  if (!d) return null;
  let h = Number(m[2]) % 12;
  if (m[4].toUpperCase() === 'PM') h += 12;
  return new Date(d[0], d[1] - 1, d[2], h, Number(m[3])).getTime();
}

/** Memorization rows have no time of day; they are stored at noon local time. */
const noon = (y: number, mo: number, d: number) => new Date(y, mo - 1, d, 12, 0).getTime();

/** Q31: page 97 is dated 3/8/25 in the sheet; the correct date is 7 March 2025. */
const DATE_FIXES: Record<number, { from: string; to: [number, number, number] }> = {
  97: { from: '3/8/25', to: [2025, 3, 7] },
};

export function importMemorizations(text: string, notes: string[] = []): Memorization[] {
  const rows = parseCsv(text).slice(1);
  const out: Memorization[] = [];
  let prevPage = 1; // Al-Fatiha is memorized before the sheet starts (Q2).
  for (const r of rows) {
    const [dateText = '', pageText = '', timeText = ''] = r.map((x) => x.trim());
    if (!dateText && !pageText) continue;
    const page = Number(pageText);
    let d = parseDmy(dateText);
    if (!d || !Number.isInteger(page)) { notes.push(`تجاوز صف حفظ غير مفهوم: ${r.join(',')}`); continue; }
    const fix = DATE_FIXES[page];
    if (fix && dateText === fix.from) { d = fix.to; notes.push(`تصحيح تاريخ الصفحة ${page} إلى ٧ مارس ٢٠٢٥`); }
    const at = noon(...d);
    // Q32, Q40: a page skipped by the sheet was memorized with the next row's page, on its date.
    for (let p = prevPage + 1; p < page; p++) {
      out.push({ page: p, at, sec: null, imported: true });
      notes.push(`الصفحة ${p} بلا صف: أُخذ تاريخ الصفحة ${page}`);
    }
    out.push({ page, at, sec: parseDur(timeText), imported: true });
    prevPage = Math.max(prevPage, page);
  }
  return out;
}

export function importRevisions(text: string, notes: string[] = []): Revision[] {
  const rows = parseCsv(text).slice(1);
  const out: Revision[] = [];
  const seen = new Set<string>();
  for (const r of rows) {
    const [dt = '', s = '', e = '', time = ''] = r.map((x) => x.trim());
    if (!dt && !s && !e) continue; // empty rows at the end of the sheet
    const key = [dt, s, e, time].join('|');
    if (seen.has(key)) { notes.push(`حذف صف مراجعة مكرر: ${dt} (${s}–${e})`); continue; } // Q36
    seen.add(key);
    const at = parseDateTime(dt); // the time is when the session ended (Q34)
    // Al-Fatiha is never part of a revision.
    const start = Math.max(2, Number(s));
    const end = Number(e);
    const sec = parseDur(time);
    if (at === null || !Number.isInteger(start) || !Number.isInteger(end) || start > end || sec === null) {
      notes.push(`تجاوز صف مراجعة غير مفهوم: ${r.join(',')}`);
      continue;
    }
    const n = end - start + 1;
    // Q35: each page gets the session average, marked as imported, with no mistakes.
    const pages = Array.from({ length: n }, (_, i) => ({ page: start + i, sec: sec / n, mistakes: null }));
    out.push({ start, end, at, sec, imported: true, pages });
  }
  return out;
}

export function importSheet(files: { kind: SheetKind; text: string }[]): ImportResult {
  const notes: string[] = [];
  const memorizations: Memorization[] = [];
  const revisions: Revision[] = [];
  for (const f of files) {
    if (f.kind === 'memorization') memorizations.push(...importMemorizations(f.text, notes));
    else revisions.push(...importRevisions(f.text, notes));
  }
  return { memorizations, revisions, notes };
}
