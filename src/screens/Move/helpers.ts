import type { Workout } from 'src/core/types';
import { routines, type Routine } from 'src/content/routines';
import { guaSha } from 'src/content/guasha';
import { microcopy } from 'src/content/microcopy';
import type { PlanKind } from 'src/core/plan';

export interface PlayerStep { name: string; seconds: number; cue: string }

export const WORKOUT_TYPES: Workout['type'][] = ['strength', 'pilates', 'yoga', 'walk', 'run', 'mobility', 'stretch', 'other'];
export const typeLabel = (t: Workout['type']) => microcopy.move.workoutTypes[t];
export const effortWord = (e: number | null) => (e ? microcopy.move.effort[e - 1] : '');
export const typeIcon = (t: Workout['type']): string => ({ strength: 'dumbbell', pilates: 'feather', yoga: 'leaf', walk: 'footprints', run: 'footprints', mobility: 'sun', stretch: 'feather', other: 'timer' } as const)[t];

/** m:ss */
export function clock(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const levelLabel = (l: Routine['level']) => (l === 'beginner' ? 'Beginner' : 'Intermediate');

/** Suggested routine for a plan: same type as the plan, rotating through the matches by day number. */
export function suggestRoutine(type: Workout['type'], kind: PlanKind, dayNumber: number): Routine | null {
  const same = routines.filter((r) => r.type === type);
  const pool = same.length ? same : routines.filter((r) => (kind === 'recovery' ? ['stretch', 'mobility', 'walk', 'yoga'] : ['strength', 'pilates', 'yoga']).includes(r.type));
  if (!pool.length) return null;
  return pool[((dayNumber % pool.length) + pool.length) % pool.length];
}

/** Gua sha steps: full uses every zone, the minimum only zones that carry minSeconds. */
export function guaShaSteps(mode: 'full' | 'min'): PlayerStep[] {
  return guaSha.zones
    .map((z) => ({ name: z.name, seconds: mode === 'full' ? z.seconds : z.minSeconds, cue: z.cue }))
    .filter((s) => s.seconds > 0);
}

export function routineSteps(r: Routine): PlayerStep[] {
  return r.steps.map((s) => ({ name: s.name, seconds: s.seconds, cue: s.cue }));
}
