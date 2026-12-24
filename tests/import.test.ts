import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { detectSheet, importMemorizations, importRevisions } from '../src/lib/importSheet';
import { soras } from '../src/lib/quran';
import { computeStats, currentJuz, currentSora, defaultRange, memorizedInSora, soraRange } from '../src/lib/stats';

// The real Sheet exports are personal data, so they stay out of the repository (tests/fixtures is
// git-ignored). Put both CSVs there to run these checks; without them this block is skipped.
const memUrl = new URL('./fixtures/Recitation Logs.csv', import.meta.url);
const revUrl = new URL('./fixtures/Revision Logs.csv', import.meta.url);
const haveSheet = existsSync(memUrl) && existsSync(revUrl);
const memCsv = haveSheet ? readFileSync(memUrl, 'utf8') : '';
const revCsv = haveSheet ? readFileSync(revUrl, 'utf8') : '';

describe.skipIf(!haveSheet)('Google Sheet import', () => {
  const mems = importMemorizations(memCsv);
  const revs = importRevisions(revCsv);

  it('detects each tab by its header', () => {
    expect(detectSheet(memCsv)).toBe('memorization');
    expect(detectSheet(revCsv)).toBe('revision');
  });

  it('imports 227 rows plus the 7 missing pages', () => {
    expect(mems).toHaveLength(234);
    const pages = mems.map((m) => m.page).sort((a, b) => a - b);
    expect(pages).toEqual(Array.from({ length: 234 }, (_, i) => i + 2));
  });

  it('gives each missing page the date of the next row (Q40)', () => {
    const p10 = mems.find((m) => m.page === 10)!;
    const p11 = mems.find((m) => m.page === 11)!;
    expect(p10.at).toBe(p11.at);
    expect(new Date(p10.at).getDate()).toBe(15);
    expect(p10.sec).toBeNull();
  });

  it('corrects page 97 to 7 March 2025 (Q31)', () => {
    const d = new Date(mems.find((m) => m.page === 97)!.at);
    expect([d.getFullYear(), d.getMonth() + 1, d.getDate()]).toEqual([2025, 3, 7]);
  });

  it('reads times as minutes:seconds (Q33)', () => {
    expect(mems.find((m) => m.page === 235)!.sec).toBe(7 * 60 + 50);
    expect(mems.filter((m) => m.sec !== null)).toHaveLength(42);
  });

  it('imports 304 revisions after dropping the duplicate (Q36)', () => {
    expect(revs).toHaveLength(304);
    const midnight = revs.filter((r) => new Date(r.at).getHours() === 0 && new Date(r.at).getMinutes() === 0);
    expect(midnight).toHaveLength(3);
  });

  it('gives every page the session average, with no mistakes (Q35)', () => {
    const last = revs[revs.length - 1];
    expect([last.start, last.end, last.sec]).toEqual([187, 207, 18 * 60 + 3]);
    expect(last.pages).toHaveLength(21);
    expect(last.pages[0].sec).toBeCloseTo(1083 / 21);
    expect(last.pages.every((p) => p.mistakes === null)).toBe(true);
    const d = new Date(last.at);
    expect([d.getHours(), d.getMinutes()]).toEqual([11, 49]);
  });

  it('matches the numbers on the approved design', () => {
    const st = computeStats(mems, revs, new Date(2026, 11, 20, 12).getTime());
    expect(st.memorized.size).toBe(235);
    expect(st.nextPage).toBe(236);
    expect(st.lastPage).toBe(235);
    expect(st.memorizationDays).toBe(224);
    expect(currentSora(st).name).toBe('يوسف');
    expect(memorizedInSora(st, currentSora(st))).toBe(1);
    expect(currentJuz(st)).toMatchObject({ juz: 12, memorized: 14, total: 20 });
    expect(defaultRange(st)).toMatchObject({ start: 228, end: 235, reason: 'last8' });
  });
});

describe('default revision range (Q12, Q37 to Q39)', () => {
  const at = Date.now();
  const upTo = (n: number) => Array.from({ length: n - 1 }, (_, i) => ({ page: i + 2, at, sec: null }));

  it('uses the last 8 pages including the new one when the Sora has 5 or fewer', () => {
    // Page 236 memorized: Yusuf has 235 (shared) and 236, so 2 pages.
    expect(defaultRange(computeStats(upTo(236), []))).toMatchObject({ start: 229, end: 236, reason: 'last8' });
  });

  it('starts at the Sora when it has more than 5 pages', () => {
    // Yusuf: 235 to 240 is 6 pages.
    expect(defaultRange(computeStats(upTo(240), []))).toMatchObject({ start: 235, end: 240, reason: 'sora' });
  });
});

describe('Al-Fatiha is never revised', () => {
  it('keeps page 1 out of the default range', () => {
    const at = Date.now();
    const mems = [2, 3, 4].map((page) => ({ page, at, sec: null }));
    expect(defaultRange(computeStats(mems, []))).toMatchObject({ start: 2, end: 4 });
  });

  it('drops page 1 from an imported revision row', () => {
    const revs = importRevisions('Date,Start Page,End Page,Recitation Time (Minutes)\n1/1/26 10:00AM,1,3,03:00\n');
    expect(revs[0].start).toBe(2);
    expect(revs[0].pages.map((p) => p.page)).toEqual([2, 3]);
  });
});

describe('picking a Sora for revision', () => {
  const at = Date.now();
  const upTo = (n: number) => Array.from({ length: n - 1 }, (_, i) => ({ page: i + 2, at, sec: null }));
  const st = computeStats(upTo(240), []);

  it('uses the whole Sora when it is completely memorized', () => {
    const hud = soras.find((s) => s.name === 'هود')!;
    expect(soraRange(st, hud)).toEqual({ start: 221, end: 235 });
  });

  it('stops at the last memorized page when the Sora is not complete', () => {
    const yusuf = soras.find((s) => s.name === 'يوسف')!;
    expect(soraRange(st, yusuf)).toEqual({ start: 235, end: 240 });
  });

  it('never includes Al-Fatiha', () => {
    expect(soraRange(st, soras[0]).start).toBe(2);
  });
});

describe('main Sora of a range', () => {
  it('picks the Sora with the most pages', async () => {
    const { mainSoraOfRange } = await import('../src/lib/quran');
    expect(mainSoraOfRange(187, 207).name).toBe('التوبة'); // starts in الأنفال
    expect(mainSoraOfRange(221, 235).name).toBe('هود'); // 221 is shared with يونس
    expect(mainSoraOfRange(235, 236).name).toBe('يوسف'); // 235 is shared with هود
  });
});
