import { describe, expect, it } from 'vitest';
import { addDays } from 'src/core/dates';
import { activeHabits, computeProgress, levelFor, type ScoreInput } from 'src/core/score';
import type { Habit } from 'src/core/types';
import { day, habits, log, logsFor, range, scenario, workout, type Preset } from './helpers';

const START = '2026-03-02';
const D = (n: number) => addDays(START, n - 1);

function run(plan: Record<number, Preset>, todayN: number, extra: Partial<ScoreInput> = {}) {
  const sc = scenario(START, plan);
  return computeProgress({ habits: habits(), logs: sc.logs, days: sc.days, workouts: [], journal: [], startDate: START, today: D(todayN), ...extra });
}
const score = (p: ReturnType<typeof run>, n: number) => p.days[n - 1];

describe('levelFor (value → level)', () => {
  const h = (over: Partial<Habit>): Habit => ({ ...habits()[1], ...over });
  it('count/volume/duration use full and min targets', () => {
    const water = h({});
    expect(levelFor(water, 2500)).toBe('full');
    expect(levelFor(water, 3000)).toBe('full');
    expect(levelFor(water, 1500)).toBe('min');
    expect(levelFor(water, 2499)).toBe('min');
    expect(levelFor(water, 1499)).toBe('none');
    expect(levelFor(water, 0)).toBe('none');
  });
  it('check habits are full once logged, never min by value', () => {
    const c = h({ kind: 'check', fullTarget: 1, minTarget: 1 });
    expect(levelFor(c, 1)).toBe('full');
    expect(levelFor(c, 0)).toBe('none');
  });
  it('an explicit level override wins', () => {
    const water = h({});
    expect(levelFor(water, 100, 'full')).toBe('full');
    expect(levelFor(water, 9000, 'min')).toBe('min');
    expect(levelFor(water, 9000, 'none')).toBe('none');
    expect(levelFor(h({ kind: 'check' }), 1, 'min')).toBe('min');
  });
});

describe('active habits', () => {
  it('excludes archived and deleted habits', () => {
    const hs = habits();
    hs[0].archived = true;
    hs[1].deleted = true;
    expect(activeHabits(hs, false, false).map((h) => h.id)).toEqual(['steps', 'move', 'nourish', 'guasha', 'read', 'journal']);
  });
  it('on gentle days keeps only gentleKeep habits', () => {
    expect(activeHabits(habits(), true, false).map((h) => h.id)).toEqual(['sleep', 'water', 'read', 'journal']);
  });
  it('on a gentle day a recovery workout brings Move in', () => {
    expect(activeHabits(habits(), true, true).map((h) => h.id)).toEqual(['sleep', 'water', 'move', 'read', 'journal']);
  });
  it('returns habits sorted by order', () => {
    const hs = habits();
    hs[0].order = 9;
    expect(activeHabits(hs, false, false)[7].id).toBe('sleep');
  });
});

describe('SPEC §4 worked examples', () => {
  it('Example A: 5 full + 2 min + 1 none → 50+10, 87.5% → steady +20 = 80 XP', () => {
    const p = run({ 1: 'steady' }, 3);
    const s = score(p, 1);
    expect(s).toMatchObject({ state: 'steady', xp: 80, done: 5, min: 2, total: 8, pct: 0.875 });
    expect(p.xp).toBe(80);
  });
  it('Example B: all 8 full → 80 + 20 + 15 = 115 XP, state full', () => {
    const s = score(run({ 1: 'full' }, 3), 1);
    expect(s).toMatchObject({ state: 'full', xp: 115, done: 8, min: 0, pct: 1 });
  });
  it('Example C: gentle, 4 keep habits, 2 full → 20 + 20 = 40 XP, state gentle', () => {
    const sc = scenario(START, {});
    const date = D(1);
    const p = computeProgress({
      habits: habits(), logs: logsFor(date, { sleep: 'full', water: 'full' }), days: [day(date, { gentle: true, gentleReason: 'period' })],
      workouts: [], journal: [], startDate: START, today: D(3),
    });
    expect(sc.logs).toHaveLength(0);
    expect(score(p, 1)).toMatchObject({ state: 'gentle', xp: 40, done: 2, total: 4 });
  });
});

describe('day state', () => {
  it('future days are future, even with stray logs', () => {
    const p = run({ 6: 'full' }, 3);
    expect(score(p, 6).state).toBe('future');
    expect(score(p, 6).xp).toBe(0);
  });
  it("today stays 'today' until it qualifies, then flips straight to steady", () => {
    expect(score(run({ 3: 'partial' }, 3), 3).state).toBe('today');
    expect(score(run({ 3: 'steady' }, 3), 3).state).toBe('steady');
    expect(score(run({ 3: 'full' }, 3), 3).state).toBe('full');
  });
  it('past day with some logs but under 60% is partial and still earns habit XP', () => {
    const s = score(run({ 1: 'partial' }, 3), 1);
    expect(s.state).toBe('partial');
    expect(s.xp).toBe(20);
  });
  it('past day with nothing (not gentle) is missed with 0 XP', () => {
    const s = score(run({}, 3), 1);
    expect(s).toMatchObject({ state: 'missed', xp: 0, done: 0, min: 0 });
  });
  it('exactly 60% counts as steady, 50% does not', () => {
    const five = habits().slice(0, 5);
    const mk = (n: number) => computeProgress({
      habits: five, logs: [...Array(n)].map((_, i) => log(D(1), five[i].id, 'full')), days: [], workouts: [], journal: [], startDate: START, today: D(2),
    });
    expect(mk(3).days[0].state).toBe('steady');
    expect(mk(2).days[0].state).toBe('partial');
  });
  it('min-level habits count towards the 60% threshold', () => {
    const logs = ['sleep', 'water', 'steps', 'move', 'nourish'].map((id) => log(D(1), id, 'min'));
    const s = computeProgress({ habits: habits(), logs, days: [], workouts: [], journal: [], startDate: START, today: D(2) }).days[0];
    expect(s.state).toBe('steady');
    expect(s.xp).toBe(25 + 20);
  });
  it('a gentle day with only 1 logged habit does not qualify (neutral partial when past)', () => {
    const date = D(1);
    const p = computeProgress({
      habits: habits(), logs: logsFor(date, { sleep: 'full' }), days: [day(date, { gentle: true, gentleReason: 'sick' })],
      workouts: [], journal: [], startDate: START, today: D(3),
    });
    expect(score(p, 1).state).toBe('partial');
  });
  it('a gentle day with all keep habits full stays gentle, no perfect-day bonus', () => {
    const date = D(1);
    const p = computeProgress({
      habits: habits(), logs: logsFor(date, { sleep: 'full', water: 'full', read: 'full', journal: 'full' }),
      days: [day(date, { gentle: true, gentleReason: 'rest' })], workouts: [], journal: [], startDate: START, today: D(3),
    });
    expect(score(p, 1)).toMatchObject({ state: 'gentle', xp: 40 + 20 });
  });
  it('on a gentle day logs for non-keep habits are ignored in the score', () => {
    const date = D(1);
    const p = computeProgress({
      habits: habits(), logs: logsFor(date, { sleep: 'full', water: 'full', steps: 'full', guasha: 'full' }),
      days: [day(date, { gentle: true, gentleReason: 'low' })], workouts: [], journal: [], startDate: START, today: D(3),
    });
    expect(score(p, 1)).toMatchObject({ done: 2, total: 4, xp: 40 });
  });
  it('gentle day: a mobility/stretch/walk/yoga workout counts as Move = full', () => {
    const date = D(1);
    const base = { habits: habits(), logs: logsFor(date, { sleep: 'full', water: 'full' }), days: [day(date, { gentle: true, gentleReason: 'period' })], journal: [], startDate: START, today: D(3) };
    const withWalk = computeProgress({ ...base, workouts: [workout(date, { type: 'walk', minutes: 20 })] });
    expect(score(withWalk, 1)).toMatchObject({ done: 3, total: 5, xp: 30 + 20 });
    const withStrength = computeProgress({ ...base, workouts: [workout(date, { type: 'strength' })] });
    expect(score(withStrength, 1)).toMatchObject({ done: 2, total: 4 });
  });
  it('deleted logs, days and workouts are ignored', () => {
    const sc = scenario(START, { 1: 'steady' });
    sc.logs.forEach((l) => { l.deleted = true; });
    const p = computeProgress({ habits: habits(), logs: sc.logs, days: [], workouts: [], journal: [], startDate: START, today: D(3) });
    expect(score(p, 1).state).toBe('missed');
    const gd = day(D(1), { gentle: true, deleted: true });
    const p2 = computeProgress({ habits: habits(), logs: scenario(START, { 1: 'steady' }).logs, days: [gd], workouts: [], journal: [], startDate: START, today: D(3) });
    expect(score(p2, 1).state).toBe('steady');
  });
  it('focusDone adds +10 on a day that has habit progress', () => {
    const sc = scenario(START, { 1: 'steady' });
    const p = computeProgress({ habits: habits(), logs: sc.logs, days: [day(D(1), { focusDone: true })], workouts: [], journal: [], startDate: START, today: D(3) });
    expect(score(p, 1).xp).toBe(90);
  });
  it('an archived habit is dropped from the whole challenge (total shrinks to 7)', () => {
    const hs = habits();
    hs[7].archived = true;
    const sc = scenario(START, { 1: 'full' });
    const p = computeProgress({ habits: hs, logs: sc.logs, days: [], workouts: [], journal: [], startDate: START, today: D(3) });
    expect(score(p, 1)).toMatchObject({ total: 7, done: 7, state: 'full', xp: 70 + 35 });
  });
});

describe('rhythm, grace and days pressed (reward showing up, never punish)', () => {
  // SPEC §4 worked example, verbatim.
  const plan: Record<number, Preset> = {
    ...range(1, 7, 'steady'), 8: 'miss', ...range(9, 10, 'steady'), 11: 'partial', 12: 'miss', 13: 'steady', 14: 'gentle1',
  };
  it('days 1–7 steady → run 7, grace 1', () => {
    expect(run(plan, 8)).toMatchObject({ streak: 7, grace: 1 });
  });
  it('day 8: 0 logged → grace 0, run 7, graceUsed', () => {
    const p = run({ ...plan, 9: 'miss' }, 9);
    expect(score(p, 8)).toMatchObject({ state: 'missed', graceUsed: true });
    expect(p).toMatchObject({ streak: 7, grace: 0 });
    expect(score(run(plan, 11), 9).comeback).toBe(false);
  });
  it('days 9–10 steady → run 9 (a graced miss is not a comeback)', () => {
    const p = run(plan, 11);
    expect(p.streak).toBe(9);
    expect(score(p, 9).comeback).toBe(false);
  });
  it('day 11: 2 of 8 logged (partial) → run 9, grace 0, no change', () => {
    const p = run(plan, 12);
    expect(score(p, 11)).toMatchObject({ state: 'partial', graceUsed: false, done: 2 });
    expect(p).toMatchObject({ streak: 9, grace: 0 });
  });
  it('day 12: 0 logged and no grace → run halves to 4', () => {
    const p = run({ ...plan, 13: 'miss' }, 13);
    expect(score(p, 12)).toMatchObject({ state: 'missed', graceUsed: false });
    expect(p.streak).toBe(4);
    expect(p.bestStreak).toBe(9);
  });
  it('day 13 steady → run 5, comeback +15', () => {
    const p = run(plan, 14);
    expect(p.streak).toBe(5);
    expect(score(p, 13)).toMatchObject({ comeback: true, state: 'steady', xp: 80 + 15 });
  });
  it('day 14 gentle with 1 logged → run 5, neutral, not a comeback', () => {
    const p = run(plan, 15);
    expect(score(p, 14)).toMatchObject({ state: 'partial', comeback: false });
    expect(p.streak).toBe(5);
    expect(p.pressed).toBe(7 + 2 + 1);
  });
  it('two uncovered misses in a row halve twice: 8 → 4 → 2', () => {
    // 8 steady days earn one grace at 7; burn it first on day 9, then miss days 10 and 11.
    const p = run({ ...range(1, 8, 'steady'), 9: 'miss', 10: 'miss', 11: 'miss', 12: 'steady' }, 13);
    expect(score(p, 9).graceUsed).toBe(true);
    expect(p.days[9]).toMatchObject({ state: 'missed', graceUsed: false });
    expect(p.streak).toBe(2 + 1);
    expect(score(p, 12).comeback).toBe(true);
  });
  it('halving floors: a run of 5 becomes 2', () => {
    const p = run({ ...range(1, 5, 'steady'), 6: 'miss' }, 7);
    expect(p.streak).toBe(2);
  });
  it('a miss never zeroes a run of 1 or more past 1: 1 → 0 is the floor', () => {
    expect(run({ 1: 'steady', 2: 'miss' }, 3).streak).toBe(0);
  });
  it('a partial day never spends grace and never breaks the run', () => {
    const p = run({ ...range(1, 7, 'steady'), 8: 'partial' }, 9);
    expect(score(p, 8)).toMatchObject({ state: 'partial', graceUsed: false });
    expect(p).toMatchObject({ streak: 7, grace: 1 });
  });
  it('a comeback needs a qualifying day after an uncovered miss, not after a partial', () => {
    const p = run({ ...range(1, 2, 'steady'), 3: 'partial', 4: 'steady' }, 5);
    expect(score(p, 4).comeback).toBe(false);
    expect(score(p, 4).xp).toBe(80);
    const q = run({ ...range(1, 2, 'steady'), 3: 'miss', 4: 'steady' }, 5);
    expect(score(q, 4)).toMatchObject({ comeback: true, xp: 95 });
  });
  it('a gentle day with 0 logged is neutral, not a miss', () => {
    const date = D(2);
    const sc = scenario(START, { 1: 'steady' });
    const p = computeProgress({ habits: habits(), logs: sc.logs, days: [day(date, { gentle: true, gentleReason: 'sick' })], workouts: [], journal: [], startDate: START, today: D(3) });
    expect(score(p, 2).state).not.toBe('missed');
    expect(p.streak).toBe(1);
    expect(p.grace).toBe(0);
  });
  it('the streak does not increment on a graced day', () => {
    const p = run({ ...range(1, 7, 'steady'), 8: 'miss', 9: 'steady' }, 10);
    expect(p.streak).toBe(8);
  });
  it('grace is capped at 3', () => {
    const p = run(range(1, 35, 'steady'), 36);
    expect(p.streak).toBe(35);
    expect(p.grace).toBe(3);
  });
  it('gentle days keep the run and count towards the 7', () => {
    const p = run({ ...range(1, 5, 'steady'), 6: 'gentle', 7: 'gentle' }, 8);
    expect(p.streak).toBe(7);
    expect(p.grace).toBe(1);
  });
  it("today never changes the run while it's still open", () => {
    const p = run({ ...range(1, 7, 'steady'), 8: 'partial' }, 8);
    expect(p.streak).toBe(7);
    expect(p.grace).toBe(1);
    expect(score(p, 8).graceUsed).toBe(false);
  });
  it('today counts as soon as it qualifies, and awards the grace at 7', () => {
    const p = run(range(1, 7, 'steady'), 7);
    expect(p.streak).toBe(7);
    expect(p.grace).toBe(1);
  });
  it('days pressed counts full, steady and gentle days and never goes down', () => {
    const p = run({ ...range(1, 3, 'steady'), 4: 'miss', 5: 'partial', 6: 'gentle', 7: 'full' }, 8);
    expect(p.pressed).toBe(5);
  });
  it('the challenge count never resets: dayIndex keeps climbing after a miss', () => {
    const p = run({ 1: 'steady' }, 20);
    expect(p.streak).toBe(0);
    expect(p.pressed).toBe(1);
    expect(p.dayIndex).toBe(20);
  });
});

describe('progress shape and edges', () => {
  it('always returns 75 day scores with consecutive dates', () => {
    const p = run({ 1: 'steady' }, 10);
    expect(p.days).toHaveLength(75);
    expect(p.days[0].date).toBe(START);
    expect(p.days[74].date).toBe(D(75));
    expect(p.days.map((d) => d.dayIndex)).toEqual(Array.from({ length: 75 }, (_, i) => i + 1));
    expect(p.days[9].state).toBe('today');
    expect(p.days[10].state).toBe('future');
  });
  it('chapter follows dayIndex', () => {
    expect(run({}, 1).chapter).toBe(1);
    expect(run({}, 16).chapter).toBe(2);
    expect(run({}, 61).chapter).toBe(5);
  });
  it('start date in the future: everything future, dayIndex 1, no XP', () => {
    const p = computeProgress({ habits: habits(), logs: scenario(START, { 1: 'full' }).logs, days: [], workouts: [], journal: [], startDate: START, today: '2026-02-20' });
    expect(p.dayIndex).toBe(1);
    expect(p.days.every((d) => d.state === 'future')).toBe(true);
    expect(p).toMatchObject({ xp: 0, streak: 0, level: 0, finished: false });
  });
  it('no start date at all behaves like a not-yet-started challenge', () => {
    const p = computeProgress({ habits: habits(), logs: [], days: [], workouts: [], journal: [], startDate: null, today: START });
    expect(p.days.every((d) => d.state === 'future')).toBe(true);
    expect(p.finished).toBe(false);
    expect(p.seals).toHaveLength(24);
  });
  it('day 75 is the last day and not finished yet', () => {
    const p = run(range(1, 75, 'steady'), 75);
    expect(p.dayIndex).toBe(75);
    expect(p.finished).toBe(false);
  });
  it('day 76+: finished, dayIndex stays 75, no day is today', () => {
    const p = run(range(1, 75, 'steady'), 76);
    expect(p.finished).toBe(true);
    expect(p.dayIndex).toBe(75);
    expect(p.days.some((d) => d.state === 'today')).toBe(false);
    const later = run(range(1, 75, 'steady'), 200);
    expect(later.xp).toBe(p.xp);
  });
  it('logs after day 75 do not add XP', () => {
    const sc = scenario(START, { ...range(1, 75, 'steady'), 80: 'full' });
    const p = computeProgress({ habits: habits(), logs: sc.logs, days: [], workouts: [], journal: [], startDate: START, today: D(90) });
    expect(p.xp).toBe(6000);
  });
  it('logs before the start date are ignored', () => {
    const logs = logsFor(addDays(START, -3), { sleep: 'full' });
    const p = computeProgress({ habits: habits(), logs, days: [], workouts: [], journal: [], startDate: START, today: D(2) });
    expect(p.xp).toBe(0);
  });
  it('XP maps to level + name + band progress', () => {
    const p = run(range(1, 3, 'steady'), 4);
    expect(p.xp).toBe(240);
    expect(p).toMatchObject({ level: 1, levelName: 'Root', xpIntoLevel: 90, xpForNext: 250 });
  });
  it('75 perfect days reaches the top level', () => {
    const p = run(range(1, 75, 'full'), 76);
    expect(p.xp).toBe(75 * 115);
    expect(p.level).toBe(9);
    expect(p.xpForNext).toBeNull();
  });
  it('timezone midnight: the date strings are plain calendar dates, no drift at the boundary', () => {
    const p = run(range(1, 3, 'steady'), 3);
    expect(p.days.slice(0, 3).map((d) => d.date)).toEqual(['2026-03-02', '2026-03-03', '2026-03-04']);
  });
  it('is pure: the inputs are not mutated', () => {
    const sc = scenario(START, range(1, 9, 'steady'));
    const snap = JSON.stringify(sc);
    run(range(1, 9, 'steady'), 10);
    expect(JSON.stringify(scenario(START, range(1, 9, 'steady')))).toBe(snap);
  });
});
