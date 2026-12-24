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

/**
 * The Sora with the most pages in a range (Omar, 24 Dec 2026); a shared page counts for each
 * Sora on it, and a tie goes to the earlier Sora.
 */
export function mainSoraOfRange(start: number, end: number): Sora {
  const count = new Map<Sora, number>();
  for (let p = clampPage(start); p <= clampPage(end); p++) for (const s of byPage[p]) count.set(s, (count.get(s) ?? 0) + 1);
  let best = byPage[clampPage(start)][0];
  for (const [s, c] of count) if (c > count.get(best)! || (c === count.get(best)! && s.n < best.n)) best = s;
  return best;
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
