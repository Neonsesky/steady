import { describe, expect, it } from 'vitest';
import { planFor } from 'src/core/plan';
import { workout } from './helpers';

const MON = '2026-12-14'; // Monday
const TRAIN = [1, 3, 5]; // Mon Wed Fri

describe('plan', () => {
  it('schedule days are training, the rest recovery', () => {
    expect(planFor({ date: MON, trainingDays: TRAIN, workouts: [] }).kind).toBe('training');
    expect(planFor({ date: '2026-12-15', trainingDays: TRAIN, workouts: [] }).kind).toBe('recovery');
    expect(planFor({ date: '2026-12-16', trainingDays: TRAIN, workouts: [] }).kind).toBe('training');
  });
  it('Sunday is 0', () => {
    expect(planFor({ date: '2026-12-13', trainingDays: [0], workouts: [] }).kind).toBe('training');
  });
  it('back-to-back training days are fine when the schedule says so', () => {
    const a = planFor({ date: MON, trainingDays: [1, 2], workouts: [] });
    const b = planFor({ date: '2026-12-15', trainingDays: [1, 2], workouts: [] });
    expect([a.kind, b.kind]).toEqual(['training', 'training']);
  });
  it('with no training days every day is recovery', () => {
    expect(planFor({ date: MON, trainingDays: [], workouts: [] }).kind).toBe('recovery');
  });
  it('a gentle day is always recovery', () => {
    const p = planFor({ date: MON, trainingDays: TRAIN, workouts: [], gentle: true });
    expect(p.kind).toBe('recovery');
    expect(p.suggestRecovery).toBe(false);
  });
  it('suggests recovery when the last two workouts averaged effort ≥ 4', () => {
    const ws = [workout('2026-12-09', { effort: 4 }), workout('2026-12-11', { effort: 5 })];
    const p = planFor({ date: MON, trainingDays: TRAIN, workouts: ws });
    expect(p.kind).toBe('training');
    expect(p.suggestRecovery).toBe(true);
  });
  it('does not suggest it at 3.5, with one workout, or when efforts are unknown', () => {
    expect(planFor({ date: MON, trainingDays: TRAIN, workouts: [workout('2026-12-09', { effort: 3 }), workout('2026-12-11', { effort: 4 })] }).suggestRecovery).toBe(false);
    expect(planFor({ date: MON, trainingDays: TRAIN, workouts: [workout('2026-12-11', { effort: 5 })] }).suggestRecovery).toBe(false);
    expect(planFor({ date: MON, trainingDays: TRAIN, workouts: [workout('2026-12-09', { effort: null }), workout('2026-12-11', { effort: null })] }).suggestRecovery).toBe(false);
  });
  it('only the two most recent workouts before the date count, and deleted ones never do', () => {
    const ws = [workout('2026-12-01', { effort: 5 }), workout('2026-12-09', { effort: 2 }), workout('2026-12-11', { effort: 3 }), workout('2026-12-12', { effort: 5, deleted: true })];
    expect(planFor({ date: MON, trainingDays: TRAIN, workouts: ws }).suggestRecovery).toBe(false);
  });
  it('no suggestion is needed on a day that is recovery already', () => {
    const ws = [workout('2026-12-09', { effort: 5 }), workout('2026-12-11', { effort: 5 })];
    expect(planFor({ date: '2026-12-15', trainingDays: TRAIN, workouts: ws }).suggestRecovery).toBe(false);
  });
  it('picks a sensible workout type, deterministically', () => {
    const t = planFor({ date: MON, trainingDays: TRAIN, workouts: [] });
    expect(['strength', 'pilates', 'yoga', 'run']).toContain(t.type);
    expect(planFor({ date: MON, trainingDays: TRAIN, workouts: [] }).type).toBe(t.type);
    const r = planFor({ date: '2026-12-15', trainingDays: TRAIN, workouts: [] });
    expect(['mobility', 'stretch', 'walk']).toContain(r.type);
    expect(t.title.length).toBeGreaterThan(2);
  });
});
