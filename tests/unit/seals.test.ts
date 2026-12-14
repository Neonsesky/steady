import { describe, expect, it } from 'vitest';
import { addDays } from 'src/core/dates';
import { computeProgress, type ScoreInput } from 'src/core/score';
import { SEAL_IDS } from 'src/core/seals';
import type { HabitLog } from 'src/core/types';
import { day, entry, habits, log, logsFor, range, scenario, type Preset } from './helpers';

const START = '2026-03-02';
const D = (n: number) => addDays(START, n - 1);

function run(plan: Record<number, Preset>, todayN: number, extra: Partial<ScoreInput> = {}) {
  const sc = scenario(START, plan);
  return computeProgress({ habits: habits(), logs: sc.logs, days: sc.days, workouts: [], journal: [], startDate: START, today: D(todayN), ...extra });
}
const seal = (p: ReturnType<typeof run>, id: string) => p.seals.find((s) => s.id === id)!;

describe('seals', () => {
  it('exposes exactly the 24 agreed ids, in order, and Progress carries one state for each', () => {
    expect(SEAL_IDS).toEqual([
      'first-steady', 'seven-row', 'fortnight', 'thirty-strong', 'hydrated-week', 'early-riser', 'steps-100k', 'steps-500k',
      'first-gentle', 'comeback', 'second-wind', 'bookworm', 'glow-ritual', 'ten-entries', 'thirty-reflections', 'perfect-day',
      'perfect-week', 'chapter-1', 'chapter-2', 'chapter-3', 'chapter-4', 'chapter-5', 'halfway', 'steady-level',
    ]);
    expect(run({}, 1).seals.map((s) => s.id)).toEqual([...SEAL_IDS]);
  });
  it('a fresh start earns nothing and every progress is within 0..1', () => {
    const p = run({}, 1);
    expect(p.seals.every((s) => !s.earned && s.earnedOn === null)).toBe(true);
    expect(p.seals.every((s) => s.progress >= 0 && s.progress <= 1)).toBe(true);
  });

  it('first-steady: earned on the first qualifying day', () => {
    const p = run({ 1: 'partial', 2: 'miss', 3: 'steady' }, 4);
    expect(seal(p, 'first-steady')).toMatchObject({ earned: true, earnedOn: D(3), progress: 1 });
    expect(seal(run({ 1: 'partial' }, 3), 'first-steady').earned).toBe(false);
  });
  it('seven-row / fortnight / thirty-strong read the rhythm, with partial progress', () => {
    const six = run(range(1, 6, 'steady'), 7);
    expect(seal(six, 'seven-row')).toMatchObject({ earned: false });
    expect(seal(six, 'seven-row').progress).toBeCloseTo(6 / 7);
    const p = run(range(1, 30, 'steady'), 31);
    expect(seal(p, 'seven-row')).toMatchObject({ earned: true, earnedOn: D(7) });
    expect(seal(p, 'fortnight')).toMatchObject({ earned: true, earnedOn: D(14) });
    expect(seal(p, 'thirty-strong')).toMatchObject({ earned: true, earnedOn: D(30) });
  });
  it('a seal once earned stays earned after the rhythm dips', () => {
    const p = run({ ...range(1, 7, 'steady'), 8: 'miss', 9: 'miss', 10: 'miss', 11: 'miss' }, 12);
    expect(p.streak).toBeLessThan(7);
    expect(seal(p, 'seven-row').earned).toBe(true);
  });
  it('hydrated-week: full water on 7 of any 10 consecutive days', () => {
    expect(seal(run(range(1, 7, 'steady'), 8), 'hydrated-week')).toMatchObject({ earned: true, earnedOn: D(7) });
    const gaps = run({ ...range(1, 3, 'steady'), 4: 'miss', ...range(5, 8, 'steady') }, 10);
    expect(seal(gaps, 'hydrated-week')).toMatchObject({ earned: true, earnedOn: D(8) });
    const thin = run({ ...range(1, 3, 'steady'), 4: 'miss', 5: 'miss', 6: 'miss', ...range(7, 9, 'steady') }, 10);
    expect(seal(thin, 'hydrated-week').earned).toBe(false);
    expect(seal(thin, 'hydrated-week').progress).toBeCloseTo(6 / 7);
  });
  it('early-riser: full sleep on 7 of any 10 consecutive nights', () => {
    expect(seal(run(range(1, 7, 'steady'), 8), 'early-riser').earned).toBe(true);
    const logs: HabitLog[] = [];
    for (let i = 1; i <= 7; i++) logs.push(log(D(i), 'sleep', i === 4 ? 'min' : 'full'));
    const six = run({}, 9, { logs });
    expect(seal(six, 'early-riser').earned).toBe(false);
    logs.push(log(D(8), 'sleep', 'full'));
    expect(seal(run({}, 9, { logs }), 'early-riser')).toMatchObject({ earned: true, earnedOn: D(8) });
  });
  it('steps-100k and steps-500k are cumulative', () => {
    const mk = (n: number) => Array.from({ length: n }, (_, i) => log(D(i + 1), 'steps', 'full', 10000));
    const p = run({}, 12, { logs: mk(10) });
    expect(seal(p, 'steps-100k')).toMatchObject({ earned: true, earnedOn: D(10), progress: 1 });
    expect(seal(p, 'steps-500k').progress).toBeCloseTo(0.2);
    const q = run({}, 60, { logs: mk(50) });
    expect(seal(q, 'steps-500k')).toMatchObject({ earned: true, earnedOn: D(50) });
    expect(seal(run({}, 12, { logs: mk(9) }), 'steps-100k').earned).toBe(false);
  });
  it('first-gentle: the first gentle day that counted', () => {
    const p = run({ 1: 'steady', 2: 'gentle' }, 4);
    expect(seal(p, 'first-gentle')).toMatchObject({ earned: true, earnedOn: D(2) });
    expect(seal(run({ 1: 'steady' }, 4), 'first-gentle').earned).toBe(false);
  });
  it('comeback and second-wind (3 comebacks)', () => {
    const p = run({ 1: 'steady', 2: 'miss', 3: 'steady', 4: 'miss', 5: 'steady', 6: 'miss', 7: 'steady' }, 8);
    expect(seal(p, 'comeback')).toMatchObject({ earned: true, earnedOn: D(3) });
    expect(seal(p, 'second-wind')).toMatchObject({ earned: true, earnedOn: D(7) });
    const two = run({ 1: 'steady', 2: 'miss', 3: 'steady', 4: 'miss', 5: 'steady' }, 8);
    expect(seal(two, 'second-wind').earned).toBe(false);
    expect(seal(two, 'second-wind').progress).toBeCloseTo(2 / 3);
  });
  it('bookworm: 300 pages cumulative', () => {
    const logs = Array.from({ length: 30 }, (_, i) => log(D(i + 1), 'read', 'full', 10));
    expect(seal(run({}, 31, { logs }), 'bookworm')).toMatchObject({ earned: true, earnedOn: D(30) });
    expect(seal(run({}, 31, { logs: logs.slice(0, 15) }), 'bookworm').progress).toBeCloseTo(0.5);
  });
  it('glow-ritual: gua sha on 20 days (min counts)', () => {
    const p = run(range(1, 20, 'steady'), 21);
    expect(seal(p, 'glow-ritual')).toMatchObject({ earned: true, earnedOn: D(20) });
    expect(seal(run(range(1, 19, 'steady'), 21), 'glow-ritual').earned).toBe(false);
  });
  it('ten-entries and thirty-reflections count real, non-deleted entries', () => {
    const journal = Array.from({ length: 30 }, (_, i) => entry(D(i + 1)));
    const p = run({}, 31, { journal });
    expect(seal(p, 'ten-entries')).toMatchObject({ earned: true, earnedOn: D(10) });
    expect(seal(p, 'thirty-reflections')).toMatchObject({ earned: true, earnedOn: D(30) });
    const junk = [...journal.slice(0, 9), entry(D(10), { deleted: true }), entry(D(11), { answer: '', gratitude: ['', '', ''] })];
    expect(seal(run({}, 31, { journal: junk }), 'ten-entries')).toMatchObject({ earned: false });
  });
  it('perfect-day: the first all-full day', () => {
    expect(seal(run({ 1: 'steady', 2: 'full' }, 4), 'perfect-day')).toMatchObject({ earned: true, earnedOn: D(2) });
    expect(seal(run({ 1: 'steady' }, 4), 'perfect-day').earned).toBe(false);
  });
  it('perfect-week: seven full days within any 10 consecutive days', () => {
    expect(seal(run(range(3, 9, 'full'), 10), 'perfect-week')).toMatchObject({ earned: true, earnedOn: D(9) });
    const loose = run({ ...range(1, 3, 'full'), 4: 'steady', ...range(5, 8, 'full') }, 10);
    expect(seal(loose, 'perfect-week')).toMatchObject({ earned: true, earnedOn: D(8) });
    const nearly = run({ ...range(1, 3, 'full'), 4: 'steady', 5: 'steady', ...range(6, 8, 'full') }, 10);
    expect(seal(nearly, 'perfect-week').earned).toBe(false);
    expect(seal(nearly, 'perfect-week').progress).toBeCloseTo(6 / 7);
  });
  it('chapter-1: earned once its last day has passed with ≥ 9 of 15 days showing up', () => {
    const plan = { ...range(1, 9, 'steady'), ...range(10, 15, 'miss') };
    const done = run(plan, 16);
    expect(seal(done, 'chapter-1')).toMatchObject({ earned: true, earnedOn: D(15) });
    const midway = run(plan, 12);
    expect(seal(midway, 'chapter-1').earned).toBe(false);
    const thin = run(range(1, 8, 'steady'), 16);
    expect(seal(thin, 'chapter-1').earned).toBe(false);
    expect(seal(thin, 'chapter-1').progress).toBeCloseTo(8 / 9);
  });
  it('chapter completion also lands on the final day itself once it qualifies', () => {
    const p = run(range(1, 15, 'steady'), 15);
    expect(seal(p, 'chapter-1')).toMatchObject({ earned: true, earnedOn: D(15) });
  });
  it('chapters 2–5 use their own day ranges', () => {
    const p = run(range(16, 30, 'steady'), 31);
    expect(seal(p, 'chapter-2')).toMatchObject({ earned: true, earnedOn: D(30) });
    expect(seal(p, 'chapter-1').earned).toBe(false);
    const full = run(range(1, 75, 'steady'), 76);
    for (const [i, id] of ['chapter-1', 'chapter-2', 'chapter-3', 'chapter-4', 'chapter-5'].entries()) {
      expect(seal(full, id)).toMatchObject({ earned: true, earnedOn: D((i + 1) * 15) });
    }
  });
  it('halfway: reaching day 38', () => {
    expect(seal(run({}, 37), 'halfway').earned).toBe(false);
    expect(seal(run({}, 37), 'halfway').progress).toBeCloseTo(37 / 38);
    expect(seal(run({}, 38), 'halfway')).toMatchObject({ earned: true, earnedOn: D(38) });
  });
  it('steady-level: the day cumulative XP first reaches 5300', () => {
    const p = run(range(1, 75, 'full'), 76);
    expect(seal(p, 'steady-level')).toMatchObject({ earned: true, earnedOn: D(47) });
    const half = run(range(1, 20, 'full'), 21);
    expect(seal(half, 'steady-level').earned).toBe(false);
    expect(seal(half, 'steady-level').progress).toBeCloseTo(2300 / 5300);
  });
  it('gentle day all-full does not unlock perfect-day', () => {
    const date = D(1);
    const p = run({}, 3, { logs: logsFor(date, { sleep: 'full', water: 'full', read: 'full', journal: 'full' }), days: [day(date, { gentle: true })] });
    expect(seal(p, 'perfect-day').earned).toBe(false);
    expect(seal(p, 'first-gentle').earned).toBe(true);
  });
});
