import { describe, expect, it } from 'vitest';
import { bestAndWeakest, habitConsistency, periodCompletion, totals, weightTrend } from 'src/core/analytics';
import { addDays } from 'src/core/dates';
import { computeProgress } from 'src/core/score';
import type { BodyEntry } from 'src/core/types';
import { entry, habits, log, range, scenario, workout, type Preset } from './helpers';

const START = '2026-03-02'; // a Monday
const D = (n: number) => addDays(START, n - 1);

function prog(plan: Record<number, Preset>, todayN: number) {
  const sc = scenario(START, plan);
  const input = { habits: habits(), logs: sc.logs, days: sc.days, workouts: [], journal: [], startDate: START, today: D(todayN) };
  return { ...input, progress: computeProgress(input) };
}

describe('periodCompletion', () => {
  it('averages day completion over elapsed days in the range', () => {
    const { progress } = prog({ ...range(1, 4, 'full'), ...range(5, 7, 'partial') }, 8);
    // 4 × 100%, 3 × 25%
    const r = periodCompletion(progress.days, { start: D(1), end: D(7) });
    expect(r.pct).toBe(Math.round(((4 + 3 * 0.25) / 7) * 100));
    expect(r.counted).toBe(7);
  });
  it('ignores future days and the still-open today', () => {
    const { progress } = prog(range(1, 3, 'full'), 4);
    const r = periodCompletion(progress.days, { start: D(1), end: D(7) });
    expect(r.counted).toBe(3);
    expect(r.pct).toBe(100);
  });
  it('is null when nothing has elapsed', () => {
    const { progress } = prog({}, 1);
    expect(periodCompletion(progress.days, { start: D(1), end: D(7) })).toEqual({ pct: null, counted: 0 });
  });
  it('compares against the previous period of the same length with a delta in points', () => {
    const { progress } = prog({ ...range(1, 7, 'steady'), ...range(8, 14, 'full') }, 15);
    const r = periodCompletion(progress.days, { start: D(8), end: D(14) }, true);
    expect(r.pct).toBe(100);
    expect(r.previousPct).toBe(88); // 7/8 = 87.5 → 88
    expect(r.delta).toBe(12);
  });
  it('delta is null when there is no previous data', () => {
    const { progress } = prog(range(1, 7, 'full'), 8);
    expect(periodCompletion(progress.days, { start: D(1), end: D(7) }, true).delta).toBeNull();
  });
});

describe('habit consistency', () => {
  it('is the share of counted days at min or better, sorted high to low', () => {
    const p = prog({ ...range(1, 4, 'steady'), 5: 'miss' }, 6);
    const rows = habitConsistency({ ...p, scores: p.progress.days, range: { start: D(1), end: D(5) } });
    const by = Object.fromEntries(rows.map((r) => [r.habitId, r]));
    expect(by.sleep.pct).toBe(80);
    expect(by.guasha.pct).toBe(80); // min counts
    expect(by.journal.pct).toBe(0);
    expect(rows[0].pct).toBeGreaterThanOrEqual(rows[rows.length - 1].pct);
    expect(rows).toHaveLength(8);
  });
  it('skips non-keep habits on gentle days', () => {
    const p = prog({ 1: 'steady', 2: 'gentle' }, 4);
    const rows = habitConsistency({ ...p, scores: p.progress.days, range: { start: D(1), end: D(2) } });
    expect(rows.find((r) => r.habitId === 'steps')).toMatchObject({ daysCounted: 1, pct: 100 });
    expect(rows.find((r) => r.habitId === 'sleep')).toMatchObject({ daysCounted: 2, pct: 100 });
  });
  it('leaves archived habits out', () => {
    const p = prog({ 1: 'steady' }, 3);
    const hs = habits();
    hs[3].archived = true;
    const rows = habitConsistency({ ...p, habits: hs, scores: p.progress.days, range: { start: D(1), end: D(2) } });
    expect(rows.map((r) => r.habitId)).not.toContain('move');
  });
  it('bestAndWeakest pick the ends of the ranking and need real data', () => {
    const p = prog({ ...range(1, 4, 'steady'), 5: 'miss' }, 6);
    const rows = habitConsistency({ ...p, scores: p.progress.days, range: { start: D(1), end: D(5) } });
    const bw = bestAndWeakest(rows);
    expect(bw.best?.habitId).toBe('sleep');
    expect(bw.weakest?.habitId).toBe('journal');
    expect(bestAndWeakest([])).toEqual({ best: null, weakest: null });
  });
});

describe('totals', () => {
  it('sums steps, litres, pages, minutes, gua sha sessions and journal entries', () => {
    const logs = [
      log(D(1), 'steps', 'full', 10450), log(D(2), 'steps', 'min', 6200),
      log(D(1), 'water', 'full', 2500), log(D(2), 'water', 'min', 1750),
      log(D(1), 'read', 'full', 12), log(D(2), 'read', 'min', 3),
      log(D(1), 'guasha', 'full', 5), log(D(2), 'guasha', 'none', 0), log(D(3), 'guasha', 'min', 1),
    ];
    const t = totals({ logs, workouts: [workout(D(1), { minutes: 45 }), workout(D(2), { minutes: 20, type: 'walk' }), workout(D(3), { minutes: 99, deleted: true })], journal: [entry(D(1)), entry(D(2), { deleted: true }), entry(D(3), { answer: '', gratitude: ['x', '', ''] })] });
    expect(t).toEqual({ steps: 16650, litres: 4.3, pages: 15, workoutMinutes: 65, guashaSessions: 2, journalEntries: 2 });
  });
  it('ignores deleted logs and empty input', () => {
    expect(totals({ logs: [{ ...log(D(1), 'steps', 'full', 5000), deleted: true }], workouts: [], journal: [] })).toEqual({
      steps: 0, litres: 0, pages: 0, workoutMinutes: 0, guashaSessions: 0, journalEntries: 0,
    });
  });
  it('can be limited to a date range', () => {
    const logs = [log(D(1), 'steps', 'full', 1000), log(D(9), 'steps', 'full', 2000)];
    expect(totals({ logs, workouts: [], journal: [], range: { start: D(8), end: D(14) } }).steps).toBe(2000);
  });
});

describe('weight trend', () => {
  const b = (date: string, weightKg: number | null, over: Partial<BodyEntry> = {}): BodyEntry => ({
    id: date, date, weightKg, waistCm: null, hipsCm: null, chestCm: null, armCm: null, thighCm: null, note: '', updated_at: '', deleted: false, ...over,
  });
  it('7-day moving average over the entries in the window', () => {
    const rows = weightTrend([b(D(1), 68), b(D(2), 70), b(D(3), 69)]);
    expect(rows.map((r) => r.avg)).toEqual([68, 69, 69]);
    expect(rows.map((r) => r.weight)).toEqual([68, 70, 69]);
  });
  it('drops entries older than 7 days from the window', () => {
    const rows = weightTrend([b(D(1), 70), b(D(8), 68)]);
    expect(rows[1].avg).toBe(68);
    const rows2 = weightTrend([b(D(1), 70), b(D(7), 68)]);
    expect(rows2[1].avg).toBe(69);
  });
  it('skips null and deleted entries and sorts by date', () => {
    const rows = weightTrend([b(D(3), 69), b(D(2), null), b(D(1), 70, { deleted: true }), b(D(4), 68)]);
    expect(rows.map((r) => r.date)).toEqual([D(3), D(4)]);
    expect(rows[1].avg).toBe(68.5);
  });
  it('rounds the average to one decimal place', () => {
    const rows = weightTrend([b(D(1), 68.1), b(D(2), 68.2), b(D(3), 68.4)]);
    expect(rows[2].avg).toBe(68.2);
  });
});
