import { diffDays } from './dates';
import { LEVEL_THRESHOLDS } from './levels';
import type { Timeline } from './score';
import type { DayScore, HabitLog, ISODate, JournalEntry, SealState } from './types';

export const SEAL_IDS = [
  'first-steady', 'seven-row', 'fortnight', 'thirty-strong', 'hydrated-week', 'early-riser', 'steps-100k', 'steps-500k',
  'first-gentle', 'comeback', 'second-wind', 'bookworm', 'glow-ritual', 'ten-entries', 'thirty-reflections', 'perfect-day',
  'perfect-week', 'chapter-1', 'chapter-2', 'chapter-3', 'chapter-4', 'chapter-5', 'halfway', 'steady-level',
] as const;
export type SealId = (typeof SEAL_IDS)[number];

export interface SealContext {
  timeline: Timeline;
  logs: HabitLog[];
  journal: JournalEntry[];
  startDate: ISODate;
  today: ISODate;
}
type Result = Omit<SealState, 'id'>;

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const qualifies = (s: DayScore) => s.state === 'full' || s.state === 'steady' || s.state === 'gentle';
const have = (earnedOn: ISODate | null | undefined, progress: number): Result =>
  earnedOn ? { earned: true, earnedOn, progress: 1 } : { earned: false, earnedOn: null, progress: clamp01(progress) };

/** Date on which a running tally of `n` was reached (dates ascending, one per count). */
const nthDate = (dates: ISODate[], n: number): ISODate | null => dates[n - 1] ?? null;

/** "7 of any 10 consecutive calendar days": the best count of `ok` days in any rolling window, and the date it first hit `need`. */
function windowOf(scores: DayScore[], ok: (s: DayScore) => boolean, need = 7, size = 10) {
  let best = 0, hit: ISODate | null = null;
  for (let i = 0; i < scores.length; i++) {
    if (scores[i].state === 'future') break;
    const count = scores.slice(Math.max(0, i - size + 1), i + 1).filter((s) => s.state !== 'future' && ok(s)).length;
    best = Math.max(best, count);
    if (count >= need && !hit) hit = scores[i].date;
  }
  return { best: Math.min(best, need), hit };
}

export function evaluateSeals(ctx: SealContext): SealState[] {
  const { timeline: t, startDate, today } = ctx;
  const scores = t.scores;
  const inWindow = (d: ISODate) => d >= scores[0].date && d <= scores[scores.length - 1].date && d <= today;
  const logs = ctx.logs.filter((l) => !l.deleted && inWindow(l.date));
  const byHabit = (id: string) => logs.filter((l) => l.habitId === id).sort((a, b) => a.date.localeCompare(b.date));

  const fullOn = (id: string) => new Set(byHabit(id).filter((l) => l.level === 'full').map((l) => l.date));
  const windowForHabit = (id: string) => {
    const set = fullOn(id);
    return windowOf(scores, (s) => set.has(s.date));
  };
  const cumulative = (id: string, target: number) => {
    let sum = 0, on: ISODate | null = null;
    for (const l of byHabit(id)) {
      sum += l.value;
      if (sum >= target && !on) on = l.date;
    }
    return { sum, on };
  };
  const streakSeal = (n: number): Result => {
    const i = t.streakAt.findIndex((s) => s >= n);
    return have(i >= 0 ? scores[i].date : null, t.bestStreak / n);
  };
  const entries = ctx.journal
    .filter((e) => !e.deleted && inWindow(e.date) && (e.answer.trim() !== '' || e.gratitude.some((g) => g.trim() !== '')))
    .map((e) => e.date)
    .sort();
  const chapter = (c: number): Result => {
    const first = (c - 1) * 15;
    const slice = scores.slice(first, first + 15);
    const count = slice.filter(qualifies).length;
    const end = slice[slice.length - 1];
    const resolved = end.state !== 'future' && end.state !== 'today';
    if (resolved && count >= 9) return have(end.date, 1);
    return { earned: false, earnedOn: null, progress: Math.min(0.99, count / 9) };
  };
  const rawDay = diffDays(startDate, today) + 1;
  const first = (pred: (s: DayScore) => boolean) => scores.find((s) => s.state !== 'future' && pred(s))?.date ?? null;

  const hydrated = windowForHabit('water');
  const riser = windowForHabit('sleep');
  const steps100 = cumulative('steps', 100_000);
  const steps500 = cumulative('steps', 500_000);
  const pages = cumulative('read', 300);
  const glowDates = byHabit('guasha').filter((l) => l.level !== 'none').map((l) => l.date);
  const perfectWeek = windowOf(scores, (s) => s.state === 'full');
  const xpTop = LEVEL_THRESHOLDS[9];
  const xpIdx = t.xpAt.findIndex((x) => x >= xpTop);

  const out: Record<SealId, Result> = {
    'first-steady': have(first((s) => s.state === 'steady' || s.state === 'full'), 0),
    'seven-row': streakSeal(7),
    'fortnight': streakSeal(14),
    'thirty-strong': streakSeal(30),
    'hydrated-week': have(hydrated.hit, hydrated.best / 7),
    'early-riser': have(riser.hit, riser.best / 7),
    'steps-100k': have(steps100.on, steps100.sum / 100_000),
    'steps-500k': have(steps500.on, steps500.sum / 500_000),
    'first-gentle': have(first((s) => s.state === 'gentle'), 0),
    'comeback': have(t.comebackDates[0], 0),
    'second-wind': have(t.comebackDates[2], t.comebackDates.length / 3),
    'bookworm': have(pages.on, pages.sum / 300),
    'glow-ritual': have(nthDate(glowDates, 20), glowDates.length / 20),
    'ten-entries': have(nthDate(entries, 10), entries.length / 10),
    'thirty-reflections': have(nthDate(entries, 30), entries.length / 30),
    'perfect-day': have(first((s) => s.state === 'full'), 0),
    'perfect-week': have(perfectWeek.hit, perfectWeek.best / 7),
    'chapter-1': chapter(1),
    'chapter-2': chapter(2),
    'chapter-3': chapter(3),
    'chapter-4': chapter(4),
    'chapter-5': chapter(5),
    'halfway': have(rawDay >= 38 ? scores[37].date : null, rawDay / 38),
    'steady-level': have(xpIdx >= 0 ? scores[xpIdx].date : null, t.xp / xpTop),
  };
  return SEAL_IDS.map((id) => ({ id, ...out[id] }));
}
