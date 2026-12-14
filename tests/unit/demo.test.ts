import { describe, expect, it } from 'vitest';
import { computeProgress } from 'src/core/score';
import { addDays } from 'src/core/dates';
import { buildDemo } from 'src/data/demo';

const REAL = '2026-12-14';
const prog = (d: ReturnType<typeof buildDemo>) =>
  computeProgress({ habits: d.habits, logs: d.logs, days: d.days, workouts: d.workouts, journal: d.journal, startDate: d.startDate, today: d.today });

describe('demo profile', () => {
  const d = buildDemo(REAL);
  const p = prog(d);
  it('lands on day 38 with today = the real date', () => {
    expect(d.today).toBe(REAL);
    expect(p.dayIndex).toBe(38);
    expect(d.settings.onboarded).toBe(true);
    expect(d.settings.name).toBe('Shady');
  });
  it('has the SPEC mix: mostly steady, 3 partial, 2 missed with 1 graced, 2 gentle, a perfect week', () => {
    const past = p.days.slice(0, 37);
    const count = (s: string) => past.filter((x) => x.state === s).length;
    expect(count('partial')).toBeGreaterThanOrEqual(3);
    expect(count('missed')).toBeGreaterThanOrEqual(1);
    expect(past.filter((x) => (x.state === 'missed' || x.state === 'partial') && x.graceUsed).length).toBeGreaterThanOrEqual(1);
    expect(count('gentle')).toBe(2);
    expect(count('steady') + count('full')).toBeGreaterThan(24);
    expect(p.seals.find((s) => s.id === 'perfect-week')?.earned).toBe(true);
    expect(p.seals.find((s) => s.id === 'halfway')?.earned).toBe(true);
  });
  it('is varied, not uniform: several distinct values per measured habit', () => {
    for (const id of ['steps', 'water', 'sleep', 'read']) {
      const vals = new Set(d.logs.filter((l) => l.habitId === id).map((l) => l.value));
      expect(vals.size).toBeGreaterThan(8);
    }
  });
  it('weight trends 68.4 → 66.9 with noise', () => {
    const w = d.body.filter((b) => b.weightKg !== null).map((b) => b.weightKg as number);
    expect(w.length).toBeGreaterThan(10);
    expect(w[0]).toBeGreaterThan(67.9);
    expect(w[w.length - 1]).toBeLessThan(67.6);
    expect(new Set(w).size).toBeGreaterThan(6);
  });
  it('has workouts, journal entries on real prompt ids, and one unread note', () => {
    expect(d.workouts.length).toBeGreaterThan(10);
    expect(d.journal.length).toBeGreaterThan(15);
    expect(d.journal.every((j) => /^p\d\d$/.test(j.promptId))).toBe(true);
    expect(d.notes.filter((n) => !n.dismissed)).toHaveLength(1);
  });
  it('is deterministic', () => {
    expect(JSON.stringify(buildDemo(REAL))).toBe(JSON.stringify(d));
  });
  it('today is mid-flow: some logged, not yet qualifying', () => {
    expect(p.days[37].state).toBe('today');
    expect(d.logs.filter((l) => l.date === REAL).length).toBeGreaterThan(0);
  });
  it('time travel: day 1 is empty-ish, day 60 is later, day 76 is finished', () => {
    const d1 = buildDemo(REAL, 1);
    expect(prog(d1).dayIndex).toBe(1);
    expect(d1.logs.filter((l) => l.date < d1.today)).toHaveLength(0);
    expect(d1.startDate).toBe(d.startDate);
    const d60 = buildDemo(REAL, 60);
    expect(d60.today).toBe(addDays(d.startDate, 59));
    expect(prog(d60).dayIndex).toBe(60);
    const d76 = buildDemo(REAL, 76);
    expect(prog(d76).finished).toBe(true);
    expect(prog(buildDemo(REAL, 500)).finished).toBe(true);
  });
  it('the early part of a time-travelled demo equals the day-38 history', () => {
    const d20 = buildDemo(REAL, 20);
    const cut = addDays(d.startDate, 18);
    const a = d.logs.filter((l) => l.date <= cut);
    const b = d20.logs.filter((l) => l.date <= cut);
    expect(b).toEqual(a);
  });
});
