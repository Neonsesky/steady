export const LEVEL_THRESHOLDS = [0, 150, 400, 800, 1300, 1900, 2600, 3400, 4300, 5300] as const;
/** Mirrors src/content/levels.ts (W1d); kept here so core stays free of content imports. */
export const LEVEL_NAMES = ['Seed', 'Root', 'Sprout', 'Leaf', 'Stem', 'Bud', 'Bloom', 'Grove', 'Evergreen', 'Steady'] as const;
export const CHAPTER_STARTS = [1, 16, 31, 46, 61] as const;

export function levelFor(xp: number): number {
  let lv = 0;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) if (xp >= LEVEL_THRESHOLDS[i]) lv = i;
  return lv;
}

export interface LevelInfo { level: number; name: string; xpIntoLevel: number; xpForNext: number | null }

/** xpForNext is the size of the current band (so xpIntoLevel / xpForNext is the bar fill); null at the top. */
export function levelInfo(xp: number): LevelInfo {
  const level = levelFor(xp);
  const floor = LEVEL_THRESHOLDS[level];
  const next = LEVEL_THRESHOLDS[level + 1];
  return { level, name: LEVEL_NAMES[level], xpIntoLevel: Math.max(0, xp) - floor, xpForNext: next === undefined ? null : next - floor };
}

export function chapterOf(dayIndex: number): 1 | 2 | 3 | 4 | 5 {
  const i = Math.min(5, Math.max(1, Math.ceil(dayIndex / 15)));
  return i as 1 | 2 | 3 | 4 | 5;
}
