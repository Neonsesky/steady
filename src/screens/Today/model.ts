import { activeHabits } from 'src/core/score';
import { fmtDuration, fmtLitres, fmtNumber, fmtSteps } from 'src/core/dates';
import { chapters } from 'src/content/chapters';
import type { DayScore, Habit, HabitLog, Level } from 'src/core/types';
import { store } from 'src/app/store';

export type Phase = 'unset' | 'before' | 'active' | 'finished';

export interface TodayModel {
  phase: Phase;
  date: string;
  dayIndex: number;
  chapterName: string;
  gentle: boolean;
  gentleReason: string;
  /** A recovery workout was logged on a gentle day: Move counts as done. */
  recovery: boolean;
  habits: Habit[];
  logs: Map<string, HabitLog>;
  score: DayScore | null;
  /** Consecutive missed days right before today (0 when yesterday was fine). */
  missedRun: number;
  graceYesterday: boolean;
}

const RECOVERY = ['mobility', 'stretch', 'walk', 'yoga'];

/** Reads the store signals (call during render so the view stays live). */
export function readToday(): TodayModel {
  const date = store.today.value;
  const p = store.progress.value;
  const s = store.settings.value;
  const day = store.todayDay.value;
  const gentle = day?.gentle ?? false;
  const rec = gentle && store.workouts.value.some((w) => !w.deleted && w.date === date && RECOVERY.includes(w.type));
  const habits = activeHabits(store.habits.value, gentle, rec);
  const logs = new Map<string, HabitLog>();
  for (const l of store.logs.value) if (l.date === date && !l.deleted) logs.set(l.habitId, l);

  let phase: Phase = 'active';
  if (!s.startDate) phase = 'unset';
  else if (p.finished) phase = 'finished';
  else if (p.dayIndex < 1) phase = 'before';

  const idx = Math.min(75, Math.max(1, p.dayIndex));
  const score = phase === 'active' ? p.days[idx - 1] ?? null : null;
  let missedRun = 0;
  if (phase === 'active') {
    for (let i = idx - 2; i >= 0; i--) {
      const st = p.days[i].state;
      if (st === 'missed' || (st === 'partial' && !p.days[i].graceUsed)) missedRun++;
      else break;
    }
  }
  const yesterday = phase === 'active' && idx >= 2 ? p.days[idx - 2] : null;
  return {
    phase,
    date,
    dayIndex: p.dayIndex,
    chapterName: chapters[p.chapter - 1]?.name ?? '',
    gentle,
    gentleReason: day?.gentleReason ?? '',
    recovery: rec,
    habits,
    logs,
    score,
    missedRun,
    graceYesterday: !!yesterday?.graceUsed,
  };
}

export function levelOf(m: TodayModel, h: Habit): Level {
  if (m.recovery && h.id === 'move') return 'full';
  return m.logs.get(h.id)?.level ?? 'none';
}

/** One number format everywhere: 2.5 L, 10,000 steps, 7 h 30 m. */
export function fmtValue(h: Habit, v: number): string {
  if (h.kind === 'volume') return fmtLitres(v);
  if (h.kind === 'duration') return fmtDuration(v);
  if (h.kind === 'count') {
    if (h.unit === 'steps') return fmtSteps(v);
    if (h.unit === 'pages') return `${fmtNumber(v)} ${v === 1 ? 'page' : 'pages'}`;
    return `${fmtNumber(v)} ${h.unit}`.trim();
  }
  return String(v);
}
