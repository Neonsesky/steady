import { describe, expect, it } from 'vitest';
import type { Progress } from 'src/core/types';
import { baseline, completedChapters, markShown, pendingMoments } from 'src/app/momentLogic';

const prog = (over: Partial<Progress> & { comebacks?: number }): Progress => ({
  dayIndex: 10, chapter: 1, days: Array.from({ length: over.comebacks ?? 0 }, (_, i) => ({ date: `2026-01-0${i + 1}`, dayIndex: i + 1, state: 'steady', xp: 0, done: 0, min: 0, total: 8, pct: 0, graceUsed: false, comeback: true })),
  xp: 0, level: 0, levelName: 'Seed', xpIntoLevel: 0, xpForNext: 150, streak: 0, pressed: 0, bestStreak: 0, grace: 0, seals: [], finished: false, ...over,
} as Progress);

describe('moments', () => {
  it('replays nothing for the baseline', () => {
    const p = prog({ level: 3, dayIndex: 40, seals: [{ id: 'first-steady', earned: true, earnedOn: '2026-01-02', progress: 1 }] });
    expect(pendingMoments(p, baseline(p))).toEqual([]);
  });
  it('orders comeback, chapter, level, seal and shows each once', () => {
    const before = prog({ dayIndex: 15 });
    const seen = baseline(before);
    const after = prog({ dayIndex: 16, level: 1, comebacks: 1, seals: [{ id: 'first-steady', earned: true, earnedOn: '2026-01-02', progress: 1 }] });
    const ms = pendingMoments(after, seen);
    expect(ms.map((m) => m.kind)).toEqual(['comeback', 'chapter', 'level', 'seal']);
    let s = seen;
    for (const m of ms) s = markShown(s, m, after);
    expect(pendingMoments(after, s)).toEqual([]);
  });
  it('does not treat the last chapter as a chapter moment', () => {
    expect(completedChapters(76)).toEqual([1, 2, 3, 4]);
  });
});
