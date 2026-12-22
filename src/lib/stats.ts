import type { Memorization, Mistakes, Revision } from './db';
import { DEFAULT_MASTERY, type MasteryConfig } from './mastery';
import { daysBetween, dayStart } from './format';
import { FIRST_REVISION_PAGE, firstSoraOfPage, juzOfPage, juzRange, soras, sorasOnPage, TOTAL_PAGES, type Sora } from './quran';

/** One page's share of a revision session. */
export interface PageRevision {
  rev: Revision;
  sec: number;
  mistakes: Mistakes | null;
}

export interface Stats {
  now: number;
  memorized: Set<number>;
  /** Memorization session by page. */
  memByPage: Map<number, Memorization>;
  /** First unmemorized page; 605 when the whole Quran is memorized (G25). */
  nextPage: number;
  /** Highest memorized page; 0 when none. */
  lastPage: number;
  memorizationDays: number;
  lastMemorization: Memorization | null;
  /** Revisions of each page, newest first. */
  revsByPage: Map<number, PageRevision[]>;
  revisionsDesc: Revision[];
  memorizationsDesc: Memorization[];
  /** Average page seconds of the latest revision; used for estimates. */
  recentPageAvg: number;
  done: boolean;
  /** درجة الإتقان rules from Settings. */
  mastery: MasteryConfig;
}

export function computeStats(mems: Memorization[], revs: Revision[], now = Date.now(), mastery: MasteryConfig = DEFAULT_MASTERY): Stats {
  // Al-Fatiha counts as memorized (Q2).
  const memorized = new Set<number>([1]);
  const memByPage = new Map<number, Memorization>();
  for (const m of mems) {
    memorized.add(m.page);
    const prev = memByPage.get(m.page);
    if (!prev || m.at > prev.at) memByPage.set(m.page, m);
  }
  let nextPage = 1;
  while (nextPage <= TOTAL_PAGES && memorized.has(nextPage)) nextPage++;
  const lastPage = Math.max(0, ...memorized);

  const days = new Set(mems.map((m) => dayStart(m.at)));
  const memorizationsDesc = [...mems].sort((a, b) => b.at - a.at || b.page - a.page);
  const revisionsDesc = [...revs].sort((a, b) => b.at - a.at);

  const revsByPage = new Map<number, PageRevision[]>();
  for (const rev of revisionsDesc) {
    for (const p of rev.pages) {
      let list = revsByPage.get(p.page);
      if (!list) revsByPage.set(p.page, (list = []));
      list.push({ rev, sec: p.sec, mistakes: p.mistakes });
    }
  }

  const latest = revisionsDesc[0];
  const recentPageAvg = latest && latest.pages.length ? latest.sec / latest.pages.length : 60;

  return {
    now,
    memorized,
    memByPage,
    nextPage,
    lastPage,
    memorizationDays: days.size,
    lastMemorization: memorizationsDesc[0] ?? null,
    revsByPage,
    revisionsDesc,
    memorizationsDesc,
    recentPageAvg,
    done: nextPage > TOTAL_PAGES,
    mastery,
  };
}

/** The current Sora: the Sora of the next page's first line (Q17). */
export function currentSora(st: Stats): Sora {
  return firstSoraOfPage(Math.min(st.nextPage, TOTAL_PAGES));
}

/** Memorized pages of a Sora, counting a shared first page (Q37). */
export function memorizedInSora(st: Stats, s: Sora): number {
  let n = 0;
  for (let p = s.start; p <= s.end; p++) if (st.memorized.has(p)) n++;
  return n;
}

export interface DefaultRange {
  start: number;
  end: number;
  /** Why this range was chosen, for the hint under the setup. */
  reason: 'sora' | 'last8';
  sora: Sora;
  soraCount: number;
}

/**
 * The default revision range (Q12, Q37 to Q39): it ends at the last memorized page. It starts
 * at the current Sora's first page when that Sora has more than 5 memorized pages (the newest
 * page and a shared first page count); otherwise it is the last 8 pages, the newest included.
 * Al-Fatiha (page 1) is never included.
 */
export function defaultRange(st: Stats): DefaultRange {
  const end = Math.max(FIRST_REVISION_PAGE, st.lastPage);
  const sora = currentSora(st);
  const soraCount = memorizedInSora(st, sora);
  if (soraCount > 5 && sora.start <= end) return { start: sora.start, end, reason: 'sora', sora, soraCount };
  return { start: Math.max(FIRST_REVISION_PAGE, end - 7), end, reason: 'last8', sora, soraCount };
}

/**
 * The range filled in when a Sora is picked for revision (Omar, 20 Dec 2026): the whole Sora when
 * it is completely memorized, otherwise from its first page to the last memorized page.
 */
export function soraRange(st: Stats, sora: Sora): { start: number; end: number } {
  const start = Math.max(FIRST_REVISION_PAGE, sora.start);
  const complete = memorizedInSora(st, sora) === sora.pages;
  const end = complete ? sora.end : Math.min(sora.end, st.lastPage);
  return { start, end: Math.max(start, end) };
}

/** Days since the page was last revised, or memorized if that is more recent; null if neither. */
export function pageAge(st: Stats, page: number): number | null {
  const last = st.revsByPage.get(page)?.[0]?.rev.at ?? 0;
  const mem = st.memByPage.get(page)?.at ?? 0;
  const t = Math.max(last, mem);
  return t ? daysBetween(t, st.now) : null;
}

/** Freshness bucket for the map (O2): 4 freshest to 0 older than a month or never. */
export function freshness(age: number | null): 0 | 1 | 2 | 3 | 4 {
  if (age === null || age > 30) return 0;
  if (age <= 3) return 4;
  if (age <= 7) return 3;
  if (age <= 14) return 2;
  return 1;
}

export interface SoraStats {
  sora: Sora;
  memorized: number;
  complete: boolean;
  /** Revision sessions that touched any of its pages. */
  sessions: Revision[];
  /** Average page seconds within the Sora, from the last session that touched it (Q20). */
  lastAvg: number | null;
  /** Sessions that covered all its pages, newest first (Q19). */
  fullRevisions: Revision[];
}

export function soraStats(st: Stats, sora: Sora): SoraStats {
  const sessions = st.revisionsDesc.filter((r) => r.start <= sora.end && r.end >= sora.start);
  let lastAvg: number | null = null;
  const last = sessions[0];
  if (last) {
    const inSora = last.pages.filter((p) => p.page >= sora.start && p.page <= sora.end);
    if (inSora.length) lastAvg = inSora.reduce((a, p) => a + p.sec, 0) / inSora.length;
  }
  const fullRevisions = sessions.filter((r) => r.start <= sora.start && r.end >= sora.end);
  const memorized = memorizedInSora(st, sora);
  return { sora, memorized, complete: memorized === sora.pages, sessions, lastAvg, fullRevisions };
}

export interface JuzProgress {
  juz: number;
  start: number;
  end: number;
  total: number;
  memorized: number;
}

/** Progress in the Juz' of the next page (O6). */
export function currentJuz(st: Stats): JuzProgress {
  const juz = juzOfPage(Math.min(st.nextPage, TOTAL_PAGES));
  const [start, end] = juzRange(juz);
  let memorized = 0;
  for (let p = start; p <= end; p++) if (st.memorized.has(p)) memorized++;
  return { juz, start, end, total: end - start + 1, memorized };
}

/** Sum of mistakes by type over pages; null entries (imported) are skipped. */
export function sumMistakes(pages: { mistakes: Mistakes | null }[]): Mistakes {
  const out: Mistakes = [0, 0, 0, 0];
  for (const p of pages) if (p.mistakes) for (let i = 0; i < 4; i++) out[i] += p.mistakes[i];
  return out;
}

/** Whether a revision can start: at least one memorized page besides Al-Fatiha. */
export const canRevise = (st: Stats) => st.lastPage >= FIRST_REVISION_PAGE;

/** Soras with at least one memorized page, in Mushaf order. */
export function startedSoras(st: Stats): Sora[] {
  return soras.filter((s) => sorasOnPageMemorized(st, s));
}

function sorasOnPageMemorized(st: Stats, s: Sora) {
  for (let p = s.start; p <= s.end; p++) if (st.memorized.has(p)) return true;
  return false;
}

export { sorasOnPage };
