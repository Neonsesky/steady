import { DEFAULT_HABITS } from 'src/core/defaults';
import { addDays } from 'src/core/dates';
import type { Day, Habit, HabitLog, ISODate, JournalEntry, Level, Workout } from 'src/core/types';

export const T0 = '2026-01-01T08:00:00.000Z';
export const habits = (): Habit[] => DEFAULT_HABITS.map((h) => ({ ...h }));
export const IDS = ['sleep', 'water', 'steps', 'move', 'nourish', 'guasha', 'read', 'journal'] as const;

export function log(date: ISODate, habitId: string, level: Level, value = level === 'none' ? 0 : 1): HabitLog {
  return { id: `${date}:${habitId}`, date, habitId, value, level, note: '', updated_at: T0, deleted: false };
}

/** Levels per habit id → logs for one date. */
export function logsFor(date: ISODate, levels: Partial<Record<(typeof IDS)[number], Level>>): HabitLog[] {
  return Object.entries(levels).map(([id, lv]) => log(date, id, lv as Level));
}

export type Preset = 'full' | 'steady' | 'partial' | 'miss' | 'gentle' | 'gentle1';
const PRESETS: Record<Exclude<Preset, 'miss' | 'gentle' | 'gentle1'>, Partial<Record<(typeof IDS)[number], Level>>> = {
  full: { sleep: 'full', water: 'full', steps: 'full', move: 'full', nourish: 'full', guasha: 'full', read: 'full', journal: 'full' },
  // SPEC example A: 5 full + 2 min + 1 none
  steady: { sleep: 'full', water: 'full', steps: 'full', move: 'full', nourish: 'full', guasha: 'min', read: 'min', journal: 'none' },
  partial: { sleep: 'full', water: 'full' },
};

export function day(date: ISODate, extra: Partial<Day> = {}): Day {
  return { date, gentle: false, gentleReason: '', focusDone: false, mood: null, energy: null, updated_at: T0, deleted: false, ...extra };
}

/** Build logs/days from "day number → preset" over a start date. */
export function scenario(start: ISODate, plan: Record<number, Preset>) {
  const logs: HabitLog[] = [];
  const days: Day[] = [];
  for (const [n, preset] of Object.entries(plan)) {
    const date = addDays(start, Number(n) - 1);
    if (preset === 'miss') continue;
    if (preset === 'gentle') {
      days.push(day(date, { gentle: true, gentleReason: 'low' }));
      logs.push(...logsFor(date, { sleep: 'full', water: 'full', read: 'min' }));
      continue;
    }
    if (preset === 'gentle1') {
      days.push(day(date, { gentle: true, gentleReason: 'low' }));
      logs.push(...logsFor(date, { sleep: 'full' }));
      continue;
    }
    logs.push(...logsFor(date, PRESETS[preset]));
  }
  return { logs, days };
}

export function range(from: number, to: number, preset: Preset): Record<number, Preset> {
  const o: Record<number, Preset> = {};
  for (let i = from; i <= to; i++) o[i] = preset;
  return o;
}

export function workout(date: ISODate, p: Partial<Workout> = {}): Workout {
  return { id: `w-${date}-${p.type ?? 'strength'}`, date, type: 'strength', routineId: null, minutes: 40, effort: 3, note: '', updated_at: T0, deleted: false, ...p };
}

export function entry(date: ISODate, p: Partial<JournalEntry> = {}): JournalEntry {
  return { date, promptId: 'p1', answer: 'Something true.', gratitude: ['a', 'b', 'c'], updated_at: T0, deleted: false, ...p };
}
