import { addDays, dayIndexFor, diffDays } from './dates';
import { chapterOf, levelInfo } from './levels';
import { evaluateSeals } from './seals';
import type { Day, DayScore, DayState, Habit, HabitLog, ISODate, JournalEntry, Level, Progress, Workout } from './types';

export const XP = { full: 10, min: 5, steadyDay: 20, perfectDay: 15, comeback: 15, focus: 10 } as const;
export const GRACE_CAP = 3;
export const CHALLENGE_DAYS = 75;
const RECOVERY_TYPES: Workout['type'][] = ['mobility', 'stretch', 'walk', 'yoga'];

export interface ScoreInput {
  habits: Habit[];
  logs: HabitLog[];
  days: Day[];
  workouts: Workout[];
  journal: JournalEntry[];
  startDate: ISODate | null;
  today: ISODate;
}

/** Value → level. An explicit override wins; check habits are only ever min when picked explicitly. */
export function levelFor(habit: Habit, value: number, override?: Level): Level {
  if (override) return override;
  if (habit.kind === 'check') return value > 0 ? 'full' : 'none';
  if (value >= habit.fullTarget) return 'full';
  if (value >= habit.minTarget) return 'min';
  return 'none';
}

/** Habits expected on a date: not archived/deleted, sorted by order. On gentle days only gentleKeep ones,
 *  plus Move when a recovery workout was logged. Archiving drops a habit from the whole challenge. */
export function activeHabits(habits: Habit[], gentle: boolean, recoveryWorkout: boolean): Habit[] {
  return habits
    .filter((h) => !h.archived && !h.deleted)
    .filter((h) => !gentle || h.gentleKeep || (recoveryWorkout && h.id === 'move'))
    .sort((a, b) => a.order - b.order);
}

export interface Timeline {
  scores: DayScore[];
  /** streak after each day (index = dayIndex-1) */
  streakAt: number[];
  /** cumulative XP after each day */
  xpAt: number[];
  comebackDates: ISODate[];
  streak: number;
  bestStreak: number;
  grace: number;
  xp: number;
  /** days that were full, steady or gentle (qualifying) */
  pressed: number;
}


export function computeTimeline(input: ScoreInput): Timeline {
  const { habits, today } = input;
  // No start date yet: a challenge that has not begun (all future).
  const start = input.startDate ?? addDays(today, 1);

  const logMap = new Map<ISODate, Map<string, HabitLog>>();
  for (const l of input.logs) {
    if (l.deleted) continue;
    let m = logMap.get(l.date);
    if (!m) logMap.set(l.date, (m = new Map()));
    m.set(l.habitId, l);
  }
  const dayMap = new Map<ISODate, Day>();
  for (const d of input.days) if (!d.deleted) dayMap.set(d.date, d);
  const recovery = new Set<ISODate>();
  for (const w of input.workouts) if (!w.deleted && RECOVERY_TYPES.includes(w.type)) recovery.add(w.date);

  const scores: DayScore[] = [];
  const streakAt: number[] = [];
  const xpAt: number[] = [];
  const comebackDates: ISODate[] = [];
  let streak = 0, best = 0, grace = 0, xp = 0, prevMiss = false, pressed = 0;

  for (let i = 0; i < CHALLENGE_DAYS; i++) {
    const date = addDays(start, i);
    const future = date > today;
    const isToday = date === today;
    const gentle = dayMap.get(date)?.gentle ?? false;
    const rec = gentle && recovery.has(date);
    const active = activeHabits(habits, gentle, rec);
    const logs = logMap.get(date);
    let done = 0, min = 0;
    for (const h of active) {
      const lv: Level = h.id === 'move' && rec ? 'full' : (logs?.get(h.id)?.level ?? 'none');
      if (lv === 'full') done++;
      else if (lv === 'min') min++;
    }
    const total = active.length;
    const logged = done + min;
    const pct = total ? logged / total : 0;

    let q: DayState | null = null;
    if (!future && total > 0) {
      if (gentle) q = logged >= 2 ? 'gentle' : null;
      else if (done === total) q = 'full';
      else if (logged * 10 >= total * 6) q = 'steady';
    }
    // Only a past, non-gentle day with nothing logged is a miss. Partial days and thin gentle days are neutral.
    const isMiss = !future && !isToday && !q && !gentle && logged === 0;
    const state: DayState = future ? 'future' : q ?? (isToday ? 'today' : isMiss ? 'missed' : 'partial');

    let graceUsed = false, comeback = false;
    if (!future) {
      if (q) {
        streak++;
        best = Math.max(best, streak);
        pressed++;
        comeback = prevMiss;
        prevMiss = false;
        if (streak % 7 === 0) grace = Math.min(GRACE_CAP, grace + 1);
      } else if (isMiss) {
        if (grace > 0) { grace--; graceUsed = true; prevMiss = false; }
        else { streak = Math.floor(streak / 2); prevMiss = true; }
      }
    }
    if (comeback) comebackDates.push(date);

    let dayXp = 0;
    if (!future) {
      dayXp = done * XP.full + min * XP.min;
      if (q) dayXp += XP.steadyDay;
      if (q === 'full') dayXp += XP.perfectDay;
      if (comeback) dayXp += XP.comeback;
      if (dayMap.get(date)?.focusDone) dayXp += XP.focus;
    }
    xp += dayXp;
    streakAt.push(streak);
    xpAt.push(xp);
    scores.push({ date, dayIndex: i + 1, state, xp: dayXp, done, min, total, pct, graceUsed, comeback });
  }
  return { scores, streakAt, xpAt, comebackDates, streak, bestStreak: best, grace, xp, pressed };
}

/** Everything gamified, derived. Never stored. */
export function computeProgress(input: ScoreInput): Progress {
  const t = computeTimeline(input);
  const start = input.startDate ?? addDays(input.today, 1);
  const dayIndex = dayIndexFor(start, input.today);
  const info = levelInfo(t.xp);
  return {
    dayIndex,
    chapter: chapterOf(dayIndex),
    days: t.scores,
    xp: t.xp,
    level: info.level,
    levelName: info.name,
    xpIntoLevel: info.xpIntoLevel,
    xpForNext: info.xpForNext,
    streak: t.streak,
    pressed: t.pressed,
    bestStreak: t.bestStreak,
    grace: t.grace,
    seals: evaluateSeals({ timeline: t, logs: input.logs, journal: input.journal, startDate: start, today: input.today }),
    finished: input.startDate !== null && diffDays(start, input.today) >= CHALLENGE_DAYS,
  };
}
