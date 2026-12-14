import { describe, expect, it } from 'vitest';
import { CHAPTER_STARTS, LEVEL_NAMES, LEVEL_THRESHOLDS, chapterOf, levelFor, levelInfo } from 'src/core/levels';

describe('levels', () => {
  it('has the ten SPEC thresholds and names', () => {
    expect(LEVEL_THRESHOLDS).toEqual([0, 150, 400, 800, 1300, 1900, 2600, 3400, 4300, 5300]);
    expect(LEVEL_NAMES).toEqual(['Seed', 'Root', 'Sprout', 'Leaf', 'Stem', 'Bud', 'Bloom', 'Grove', 'Evergreen', 'Steady']);
  });
  it('levelFor handles boundaries', () => {
    expect(levelFor(0)).toBe(0);
    expect(levelFor(149)).toBe(0);
    expect(levelFor(150)).toBe(1);
    expect(levelFor(5299)).toBe(8);
    expect(levelFor(5300)).toBe(9);
    expect(levelFor(99999)).toBe(9);
    expect(levelFor(-5)).toBe(0);
  });
  it('levelInfo reports progress into the band and its size', () => {
    expect(levelInfo(250)).toEqual({ level: 1, name: 'Root', xpIntoLevel: 100, xpForNext: 250 });
    expect(levelInfo(0)).toEqual({ level: 0, name: 'Seed', xpIntoLevel: 0, xpForNext: 150 });
  });
  it('the top level has no next band', () => {
    expect(levelInfo(6000)).toEqual({ level: 9, name: 'Steady', xpIntoLevel: 700, xpForNext: null });
  });
  it('chapters are 1-15, 16-30, 31-45, 46-60, 61-75', () => {
    expect(CHAPTER_STARTS).toEqual([1, 16, 31, 46, 61]);
    expect([1, 15, 16, 30, 31, 45, 46, 60, 61, 75].map(chapterOf)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
    expect(chapterOf(0)).toBe(1);
    expect(chapterOf(99)).toBe(5);
  });
});
