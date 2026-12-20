import { JUZ_STARTS, SORAS, TOTAL_PAGES } from '../data/quran';

export { TOTAL_PAGES };

export interface Sora {
  /** 1-based Sora number. */
  n: number;
  name: string;
  start: number;
  end: number;
  pages: number;
}

export const soras: Sora[] = SORAS.map(([name, start, end], i) => ({
  n: i + 1,
  name,
  start,
  end,
  pages: end - start + 1,
}));

/** Soras that have a line on the page, in Mushaf order (Q18). */
const byPage: Sora[][] = Array.from({ length: TOTAL_PAGES + 1 }, () => []);
for (const s of soras) for (let p = s.start; p <= s.end; p++) byPage[p].push(s);

export function sorasOnPage(page: number): Sora[] {
  return byPage[clampPage(page)];
}

/** The Sora of the page's first line (Q17). */
export function firstSoraOfPage(page: number): Sora {
  return byPage[clampPage(page)][0];
}

/** Names of every Sora on the page, joined: "هود · يوسف". */
export function soraNamesOnPage(page: number): string {
  return sorasOnPage(page).map((s) => s.name).join(' · ');
}

export function juzOfPage(page: number): number {
  let j = 0;
  while (j < JUZ_STARTS.length - 1 && JUZ_STARTS[j + 1] <= page) j++;
  return j + 1;
}

export function juzRange(juz: number): [number, number] {
  const start = JUZ_STARTS[juz - 1];
  const end = juz < JUZ_STARTS.length ? JUZ_STARTS[juz] - 1 : TOTAL_PAGES;
  return [start, end];
}

/** Al-Fatiha (page 1) counts as memorized but is never part of a revision. */
export const FIRST_REVISION_PAGE = 2;

export function clampPage(p: number): number {
  return Math.max(1, Math.min(TOTAL_PAGES, Math.round(p)));
}
