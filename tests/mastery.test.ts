import { describe, expect, it } from 'vitest';
import type { Mistakes, Revision } from '../src/lib/db';
import { DEFAULT_MASTERY, normalizeMastery, groupGrade, lastRevised, revisedColor, masteryByJuz, pageGrade, sessionGrade, soraMastery } from '../src/lib/mastery';
import { soras } from '../src/lib/quran';
import { computeStats } from '../src/lib/stats';

const M = (n: number): Mistakes => [n, 0, 0, 0];

describe('page grade', () => {
  it('follows the thresholds', () => {
    expect(pageGrade(52, M(0))).toBe(3);
    expect(pageGrade(53, M(0))).toBe(2);
    expect(pageGrade(30, M(1))).toBe(2);
    expect(pageGrade(55, M(1))).toBe(2);
    expect(pageGrade(56, M(0))).toBe(1);
    expect(pageGrade(60, [1, 1, 1, 0])).toBe(1);
    expect(pageGrade(61, M(0))).toBe(0);
    expect(pageGrade(40, M(4))).toBe(0);
  });
  it('gives no grade without mistake counts or time', () => {
    expect(pageGrade(40, null)).toBeNull();
    expect(pageGrade(0, M(0))).toBeNull();
  });
});

describe('group grade', () => {
  const rep = (g: 0 | 1 | 2 | 3, n: number) => Array(n).fill(g);
  it('counts pages at a level or better', () => {
    expect(groupGrade([...rep(3, 19), 2])).toBe(3); // 95% متقن, rest ممتاز
    expect(groupGrade([...rep(3, 18), 2, 2])).toBe(2); // 90% متقن is not enough for متقن
    expect(groupGrade([...rep(3, 10), ...rep(2, 10)])).toBe(2);
    expect(groupGrade([...rep(3, 19), 1])).toBe(2); // a جيد page caps it at ممتاز
    expect(groupGrade([...rep(2, 8), 1, 1])).toBe(1);
    expect(groupGrade([...rep(3, 30), 0])).toBe(0); // any ضعيف page
  });
  it('is ungraded when a page is', () => {
    expect(groupGrade([3, null])).toBeNull();
    expect(groupGrade([])).toBeNull();
  });
});

describe('Sora mastery', () => {
  const mems = Array.from({ length: 234 }, (_, i) => ({ page: i + 2, at: 1000 + i, sec: 300 }));
  const rev = (id: number, start: number, end: number, at: number, sec: number, m: number | null): Revision => ({
    id, start, end, at, sec: sec * (end - start + 1),
    pages: Array.from({ length: end - start + 1 }, (_, i) => ({ page: start + i, sec, mistakes: m === null ? null : M(m) })),
  });
  const yusuf = soras[11]; // pages 235–248, 235 memorized

  it('grades from each page\u2019s last session and skips unmemorized pages', () => {
    const st = computeStats(mems, [rev(1, 221, 235, 5000, 70, 2), rev(2, 235, 235, 6000, 50, 0)], 9000);
    const y = soraMastery(st, yusuf);
    expect(y.pages.map((p) => p.page)).toEqual([235]);
    expect(y.grade).toBe(3);
    expect(y.lastWhole?.at).toBe(6000);
    const hud = soraMastery(st, soras[10]);
    expect(hud.pages).toHaveLength(15);
    expect(hud.pages[14].grade).toBe(3); // page 235 from the newer session
    expect(hud.grade).toBe(0);
    expect(hud.lastWhole?.at).toBe(6000); // 221–235 then 235 the same day
  });
  it('leaves imported sessions ungraded', () => {
    const st = computeStats(mems, [rev(1, 221, 235, 5000, 50, null)], 9000);
    expect(soraMastery(st, soras[10]).grade).toBeNull();
    expect(soraMastery(st, soras[10]).graded).toBe(0);
  });
  it('lists started Soras by Juz\u2019, without Al-Fatiha', () => {
    const rows = masteryByJuz(computeStats(mems, [], 9000));
    expect(rows[0].juz).toBe(1);
    expect(rows[0].soras.map((s) => s.sora.name)).toEqual(['البقرة']);
    expect(rows.flatMap((r) => r.soras).map((s) => s.sora.n)).toEqual(Array.from({ length: 11 }, (_, i) => i + 2));
  });
  it('grades a session range', () => {
    expect(sessionGrade([{ sec: 50, mistakes: M(0) }, { sec: 54, mistakes: M(1) }])).toBe(2);
  });

  it('counts a Sora revised over sessions within 5 days', () => {
    const D = 86400000, t0 = new Date(2026, 11, 1, 12).getTime();
    const hudPages = Array.from({ length: 15 }, (_, i) => 221 + i);
    const st1 = computeStats(mems, [rev(1, 221, 228, t0, 50, 0), rev(2, 229, 235, t0 + 5 * D, 50, 0)], t0 + 9 * D);
    const w = lastRevised(st1, hudPages);
    expect(w?.at).toBe(t0 + 5 * D);
    expect(w?.sessions.map((r) => r.id)).toEqual([2, 1]);
    const st2 = computeStats(mems, [rev(1, 221, 228, t0, 50, 0), rev(2, 229, 235, t0 + 6 * D, 50, 0)], t0 + 9 * D);
    expect(lastRevised(st2, hudPages)).toBeNull();
    // an older full session still counts when the newer partial one can't complete it
    const st3 = computeStats(mems, [rev(1, 221, 235, t0, 50, 0), rev(2, 229, 235, t0 + 8 * D, 50, 0)], t0 + 9 * D);
    expect(lastRevised(st3, hudPages)?.at).toBe(t0);
  });
  it('colors the age', () => {
    expect(revisedColor(30)).toBe('var(--green)');
    expect(revisedColor(31)).toBe('#f0a35e');
    expect(revisedColor(60)).toBe('#f0a35e');
    expect(revisedColor(61)).toBe('var(--red)');
    expect(revisedColor(null)).toBe('var(--red)');
  });

  it('counts Al-Baqara revised without page 2', () => {
    const st = computeStats(mems, [rev(1, 3, 49, 5000, 50, 0)], 9000);
    expect(soraMastery(st, soras[1]).lastWhole?.at).toBe(5000);
    expect(soraMastery(st, soras[1]).grade).toBeNull(); // page 2 is still graded, and it has no session
  });
});

describe('configurable rules', () => {
  it('can grade on time or mistakes alone', () => {
    const time = { ...DEFAULT_MASTERY, basis: 'time' as const };
    expect(pageGrade(50, M(5), time)).toBe(3);
    const mis = { ...DEFAULT_MASTERY, basis: 'mistakes' as const };
    expect(pageGrade(200, M(0), mis)).toBe(3);
    expect(pageGrade(200, M(2), mis)).toBe(1);
    expect(pageGrade(50, null, time)).toBeNull(); // imported stays ungraded
  });
  it('uses the saved limits and percentages', () => {
    const c = normalizeMastery({ page: [{ sec: 90, mistakes: 5 }, { sec: 70, mistakes: 2 }, { sec: 60, mistakes: 0 }], sora: [50, 80, 100] });
    expect(pageGrade(60, M(0), c)).toBe(3);
    expect(pageGrade(65, M(2), c)).toBe(2);
    expect(groupGrade([3, 3, 3, 2], c)).toBe(2); // متقن needs 100%
    expect(groupGrade([3, 3, 3, 3], c)).toBe(3);
  });
  it('falls back to the defaults for missing or bad values', () => {
    expect(normalizeMastery(null)).toEqual(DEFAULT_MASTERY);
    expect(normalizeMastery({ basis: 'x', sora: [-5, 'a', 400] }).sora).toEqual([1, 90, 100]);
  });
});
