import type { Mistakes, Revision } from './db';
import { FIRST_REVISION_PAGE, soras, juzOfPage, type Sora } from './quran';
import type { Stats } from './stats';
import { daysBetween } from './format';

/** Days allowed between the first and last of the sessions that together cover a Sora. */
export const WHOLE_WINDOW_DAYS = 5;

export interface WholeRevision {
  /** The last of the covering sessions. */
  at: number;
  /** The covering sessions, newest first. */
  sessions: Revision[];
}

/**
 * When a set of pages (a Sora's memorized pages) was last revised in full (Omar, 22 Dec 2026):
 * one session or several, as long as every page was revised within 5 days of the last of them.
 * Returns the newest such time, or null.
 */
export function lastRevised(st: Stats, pages: number[]): WholeRevision | null {
  if (!pages.length) return null;
  const set = new Set(pages);
  const candidates = st.revisionsDesc.filter((r) => r.pages.some((p) => set.has(p.page)));
  for (const t of candidates) {
    const used = new Set<Revision>();
    let ok = true;
    for (const page of pages) {
      const hit = st.revsByPage.get(page)?.find((pr) => pr.rev.at <= t.at);
      if (!hit || daysBetween(hit.rev.at, t.at) > WHOLE_WINDOW_DAYS) { ok = false; break; }
      used.add(hit.rev);
    }
    if (ok) return { at: t.at, sessions: [...used].sort((a, b) => b.at - a.at) };
  }
  return null;
}

/** Color for how long ago a Sora was last revised in full: ≤ 30 days green, ≤ 60 orange, else red. */
export function revisedColor(days: number | null): string {
  if (days === null || days > 60) return 'var(--red)';
  if (days > 30) return '#f0a35e';
  return 'var(--green)';
}

/**
 * درجة الإتقان (Omar, 22 Dec 2026). 3 متقن, 2 ممتاز, 1 جيد, 0 ضعيف.
 * Nothing is stored: grades are worked out from the revision sessions already saved.
 */
export type Grade = 0 | 1 | 2 | 3;

export const GRADE_NAMES = ['ضعيف', 'جيد', 'ممتاز', 'متقن'] as const;
export const GRADE_COLORS = ['#ff8a80', '#d9b66f', '#7cc7ee', '#3ddc97'] as const;

export const mistakeCount = (m: Mistakes) => m[0] + m[1] + m[2] + m[3];

/** What a page grade is based on. */
export type GradeBasis = 'both' | 'time' | 'mistakes';

/**
 * The grading rules, editable in Settings and saved under meta key 'mastery'.
 * page and sora are indexed by grade - 1: [جيد, ممتاز, متقن].
 */
export interface MasteryConfig {
  basis: GradeBasis;
  /** Per level: the most seconds and the most mistakes a page may have. */
  page: [PageLimit, PageLimit, PageLimit];
  /** Per level: the share of pages (percent) that must be at that level or better. */
  sora: [number, number, number];
}
export interface PageLimit { sec: number; mistakes: number }

/** Omar's rules of 22 Dec 2026. */
export const DEFAULT_MASTERY: MasteryConfig = {
  basis: 'both',
  page: [{ sec: 60, mistakes: 3 }, { sec: 55, mistakes: 1 }, { sec: 52, mistakes: 0 }],
  sora: [90, 90, 95],
};

/** A saved config, with anything missing or invalid replaced by the default. */
export function normalizeMastery(v: unknown): MasteryConfig {
  const d = DEFAULT_MASTERY;
  const o = (v && typeof v === 'object' ? v : {}) as Partial<MasteryConfig>;
  const num = (x: unknown, def: number, min: number, max: number) =>
    typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, Math.round(x))) : def;
  return {
    basis: o.basis === 'time' || o.basis === 'mistakes' ? o.basis : 'both',
    page: d.page.map((l, i) => ({
      sec: num(o.page?.[i]?.sec, l.sec, 1, 3600),
      mistakes: num(o.page?.[i]?.mistakes, l.mistakes, 0, 99),
    })) as MasteryConfig['page'],
    sora: d.sora.map((p, i) => num(o.sora?.[i], p, 1, 100)) as MasteryConfig['sora'],
  };
}

/**
 * A page, by default: متقن no mistakes and ≤ 52 s; ممتاز at most 1 mistake and ≤ 55 s;
 * جيد at most 3 mistakes and ≤ 60 s; ضعيف otherwise. The basis can drop time or mistakes.
 * null when the session has no mistake counts (imported from the sheet; Omar chose to keep
 * those ungraded) or no time.
 */
export function pageGrade(sec: number, mistakes: Mistakes | null, cfg: MasteryConfig = DEFAULT_MASTERY): Grade | null {
  if (!mistakes || !(sec > 0)) return null;
  const m = mistakeCount(mistakes);
  for (const g of [3, 2, 1] as const) {
    const l = cfg.page[g - 1];
    if ((cfg.basis === 'mistakes' || sec <= l.sec) && (cfg.basis === 'time' || m <= l.mistakes)) return g;
  }
  return 0;
}

/**
 * A group of pages (a Sora or a session's range). A page counts toward a level when it is at
 * that level or better. By default:
 * متقن ≥ 95% متقن and none below ممتاز; ممتاز ≥ 90% ممتاز or better and none below جيد;
 * جيد ≥ 90% جيد or better and none ضعيف; ضعيف otherwise. The percentages come from the config.
 * null when any page has no grade.
 */
export function groupGrade(grades: (Grade | null)[], cfg: MasteryConfig = DEFAULT_MASTERY): Grade | null {
  if (!grades.length || grades.some((g) => g === null)) return null;
  const gs = grades as Grade[];
  const share = (lvl: Grade) => (gs.filter((g) => g >= lvl).length / gs.length) * 100;
  const min = Math.min(...gs);
  if (share(3) >= cfg.sora[2] && min >= 2) return 3;
  if (share(2) >= cfg.sora[1] && min >= 1) return 2;
  if (share(1) >= cfg.sora[0] && min >= 1) return 1;
  return 0;
}

export interface PageMastery {
  page: number;
  /** The last session that recited this page, or null if it was never revised. */
  rev: Revision | null;
  sec: number | null;
  mistakes: Mistakes | null;
  grade: Grade | null;
}

export function pageMastery(st: Stats, page: number): PageMastery {
  const last = st.revsByPage.get(page)?.[0];
  if (!last) return { page, rev: null, sec: null, mistakes: null, grade: null };
  return { page, rev: last.rev, sec: last.sec, mistakes: last.mistakes, grade: pageGrade(last.sec, last.mistakes, st.mastery) };
}

export interface SoraMastery {
  sora: Sora;
  /** Memorized pages of the Sora that can be revised (Al-Fatiha's page is left out). */
  pages: PageMastery[];
  graded: number;
  grade: Grade | null;
  /** When every memorized page of the Sora was last revised, within 5 days (see lastRevised). */
  lastWhole: WholeRevision | null;
  complete: boolean;
}

export function soraMastery(st: Stats, sora: Sora): SoraMastery {
  const pages: PageMastery[] = [];
  let all = 0;
  for (let p = sora.start; p <= sora.end; p++) {
    if (!st.memorized.has(p)) continue;
    all++;
    if (p >= FIRST_REVISION_PAGE) pages.push(pageMastery(st, p));
  }
  // Al-Baqara counts as revised in full without its first page, page 2 (Omar, 22 Dec 2026).
  const wholePages = pages.map((p) => p.page).filter((p) => !(sora.n === 2 && p === 2));
  const lastWhole = lastRevised(st, wholePages.length ? wholePages : pages.map((p) => p.page));
  return {
    sora,
    pages,
    graded: pages.filter((p) => p.grade !== null).length,
    grade: groupGrade(pages.map((p) => p.grade), st.mastery),
    lastWhole,
    complete: all === sora.pages,
  };
}

/** Grade of one revision session's range, from that session's own pages. */
export function sessionGrade(pages: { sec: number; mistakes: Mistakes | null }[], cfg: MasteryConfig = DEFAULT_MASTERY): Grade | null {
  return groupGrade(pages.map((p) => pageGrade(p.sec, p.mistakes, cfg)), cfg);
}

/** Soras with at least one memorized page that can be revised, grouped by the Juz' they start in. */
export function masteryByJuz(st: Stats): { juz: number; soras: SoraMastery[] }[] {
  const out = new Map<number, SoraMastery[]>();
  for (const s of soras) {
    const m = soraMastery(st, s);
    if (!m.pages.length) continue;
    const juz = juzOfPage(s.start);
    if (!out.has(juz)) out.set(juz, []);
    out.get(juz)!.push(m);
  }
  return [...out].map(([juz, list]) => ({ juz, soras: list }));
}
