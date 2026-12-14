import { diffDays, weekday } from './dates';
import type { ISODate, Workout } from './types';

export type PlanKind = 'training' | 'recovery';
export interface Plan {
  kind: PlanKind;
  type: Workout['type'];
  /** Short title for the Today header, e.g. "Strength". */
  title: string;
  /** True when the schedule says train but the last two sessions were hard (avg effort ≥ 4). */
  suggestRecovery: boolean;
  reason: 'schedule' | 'rest-day' | 'no-schedule' | 'gentle' | 'rest-suggested';
}

const TRAINING: Workout['type'][] = ['strength', 'pilates', 'strength', 'yoga'];
const RECOVERY: Workout['type'][] = ['mobility', 'walk', 'stretch'];
export const TYPE_TITLES: Record<Workout['type'], string> = {
  strength: 'Strength', pilates: 'Pilates', yoga: 'Yoga flow', walk: 'Easy walk', run: 'Run', mobility: 'Mobility', stretch: 'Stretch', other: 'Movement',
};
const mod = (n: number, m: number) => ((n % m) + m) % m;

export interface PlanInput { date: ISODate; trainingDays: number[]; workouts: Workout[]; gentle?: boolean }

/** Training or recovery from the user's own schedule. Back-to-back training days are allowed exactly when scheduled. */
export function planFor(i: PlanInput): Plan {
  const days = [...new Set(i.trainingDays)].sort((a, b) => a - b);
  const wd = weekday(i.date);
  const idx = days.indexOf(wd);
  const week = Math.floor(diffDays('2026-01-05', i.date) / 7); // weeks counted from a Monday
  const recoveryType = RECOVERY[mod(diffDays('2026-01-05', i.date), RECOVERY.length)];

  const recovery = (reason: Plan['reason']): Plan => ({ kind: 'recovery', type: recoveryType, title: TYPE_TITLES[recoveryType], suggestRecovery: false, reason });
  if (i.gentle) return recovery('gentle');
  if (days.length === 0) return recovery('no-schedule');
  if (idx < 0) return recovery('rest-day');

  const type = TRAINING[mod(week * days.length + idx, TRAINING.length)];
  const last2 = i.workouts
    .filter((w) => !w.deleted && w.date < i.date)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 2);
  const suggest = last2.length === 2 && last2.every((w) => w.effort !== null) && last2.reduce((n, w) => n + (w.effort as number), 0) / 2 >= 4;
  return { kind: 'training', type, title: TYPE_TITLES[type], suggestRecovery: suggest, reason: suggest ? 'rest-suggested' : 'schedule' };
}
