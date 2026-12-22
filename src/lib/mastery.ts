import type { Mistakes, Revision } from './db';
import { FIRST_REVISION_PAGE, soras, juzOfPage, type Sora } from './quran';
import type { Stats } from './stats';

/**
 * درجة الإتقان (Omar, 22 Dec 2026). 3 متقن, 2 ممتاز, 1 جيد, 0 ضعيف.
 * Nothing is stored: grades are worked out from the revision sessions already saved.
 */
export type Grade = 0 | 1 | 2 | 3;

export const GRADE_NAMES = ['ضعيف', 'جيد', 'ممتاز', 'متقن'] as const;
export const GRADE_COLORS = ['#ff8a80', '#d9b66f', '#7cc7ee', '#3ddc97'] as const;

export const mistakeCount = (m: Mistakes) => m[0] + m[1] + m[2] + m[3];

/**
 * A page: متقن no mistakes and ≤ 52 s; ممتاز at most 1 mistake and ≤ 55 s;
 * جيد at most 3 mistakes and ≤ 60 s; ضعيف otherwise.
 * null when the session has no mistake counts (imported from the sheet) or no time.
 */
export function pageGrade(sec: number, mistakes: Mistakes | null): Grade | null {
  if (!mistakes || !(sec > 0)) return null;
  const m = mistakeCount(mistakes);
  if (m === 0 && sec <= 52) return 3;
  if (m <= 1 && sec <= 55) return 2;
  if (m <= 3 && sec <= 60) return 1;
  return 0;
}

/**
 * A group of pages (a Sora or a session's range). A page counts toward a level when it is at
 * that level or better:
 * متقن ≥ 95% متقن and none below ممتاز; ممتاز ≥ 90% ممتاز or better and none below جيد;
 * جيد ≥ 90% جيد or better and none ضعيف; ضعيف otherwise.
 * null when any page has no grade.
 */
export function groupGrade(grades: (Grade | null)[]): Grade | null {
  if (!grades.length || grades.some((g) => g === null)) return null;
  const gs = grades as Grade[];
  const share = (lvl: Grade) => gs.filter((g) => g >= lvl).length / gs.length;
  const min = Math.min(...gs);
  if (share(3) >= 0.95 && min >= 2) return 3;
  if (share(2) >= 0.9 && min >= 1) return 2;
  if (share(1) >= 0.9 && min >= 1) return 1;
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
  return { page, rev: last.rev, sec: last.sec, mistakes: last.mistakes, grade: pageGrade(last.sec, last.mistakes) };
}

export interface SoraMastery {
  sora: Sora;
  /** Memorized pages of the Sora that can be revised (Al-Fatiha's page is left out). */
  pages: PageMastery[];
  graded: number;
  grade: Grade | null;
  /** The last session that covered every memorized page of the Sora. */
  lastWhole: Revision | null;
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
  const first = pages[0]?.page;
  const last = pages[pages.length - 1]?.page;
  const lastWhole =
    first === undefined ? null : st.revisionsDesc.find((r) => r.start <= first && r.end >= last!) ?? null;
  return {
    sora,
    pages,
    graded: pages.filter((p) => p.grade !== null).length,
    grade: groupGrade(pages.map((p) => p.grade)),
    lastWhole,
    complete: all === sora.pages,
  };
}

/** Grade of one revision session's range, from that session's own pages. */
export function sessionGrade(pages: { sec: number; mistakes: Mistakes | null }[]): Grade | null {
  return groupGrade(pages.map((p) => pageGrade(p.sec, p.mistakes)));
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
