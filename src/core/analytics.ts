import { addDays, datesBetween, diffDays, inRange, previousRange, type DateRange } from './dates';
import { activeHabits } from './score';
import type { BodyEntry, Day, DayScore, Habit, HabitLog, ISODate, JournalEntry, Workout } from './types';

const resolved = (s: DayScore) => s.state !== 'future' && s.state !== 'today';

export interface Completion { pct: number | null; counted: number; previousPct?: number | null; delta?: number | null }

/** Average day completion (min counts) over days that are over. Future days and the still-open today are skipped. */
export function periodCompletion(scores: DayScore[], range: DateRange, withPrevious = false): Completion {
  const avg = (r: DateRange) => {
    const days = scores.filter((s) => inRange(s.date, r) && resolved(s));
    return { pct: days.length ? Math.round((days.reduce((n, s) => n + s.pct, 0) / days.length) * 100) : null, counted: days.length };
  };
  const cur = avg(range);
  if (!withPrevious) return cur;
  const prev = avg(previousRange(range));
  return { ...cur, previousPct: prev.pct, delta: cur.pct !== null && prev.pct !== null ? cur.pct - prev.pct : null };
}

export interface HabitConsistency { habitId: string; name: string; pct: number; daysLogged: number; daysCounted: number }

export interface ConsistencyInput {
  habits: Habit[]; logs: HabitLog[]; days: Day[]; scores: DayScore[]; range: DateRange; workouts?: Workout[];
}

/** Per habit: share of counted days logged at min or better. Gentle days only count the habits kept that day. */
export function habitConsistency(i: ConsistencyInput): HabitConsistency[] {
  const gentle = new Set(i.days.filter((d) => !d.deleted && d.gentle).map((d) => d.date));
  const recovery = new Set((i.workouts ?? []).filter((w) => !w.deleted && ['mobility', 'stretch', 'walk', 'yoga'].includes(w.type)).map((w) => w.date));
  const logged = new Map<string, Set<ISODate>>();
  for (const l of i.logs) {
    if (l.deleted || l.level === 'none') continue;
    let s = logged.get(l.habitId);
    if (!s) logged.set(l.habitId, (s = new Set()));
    s.add(l.date);
  }
  const days = i.scores.filter((s) => inRange(s.date, i.range) && resolved(s));
  const rows = i.habits.filter((h) => !h.archived && !h.deleted).map((h) => {
    let counted = 0, hit = 0;
    for (const s of days) {
      const g = gentle.has(s.date);
      if (!activeHabits([h], g, g && recovery.has(s.date)).length) continue;
      counted++;
      if (logged.get(h.id)?.has(s.date)) hit++;
    }
    return { habitId: h.id, name: h.name, pct: counted ? Math.round((hit / counted) * 100) : 0, daysLogged: hit, daysCounted: counted, order: h.order };
  });
  rows.sort((a, b) => b.pct - a.pct || a.order - b.order);
  return rows.map(({ order: _o, ...r }) => r);
}

/** Best = top of the ranking, weakest = bottom (ties resolved by habit order). Needs at least two habits with data. */
export function bestAndWeakest(rows: HabitConsistency[]): { best: HabitConsistency | null; weakest: HabitConsistency | null } {
  const real = rows.filter((r) => r.daysCounted > 0);
  if (real.length === 0) return { best: null, weakest: null };
  return { best: real[0], weakest: real.length > 1 ? real[real.length - 1] : null };
}

export interface Totals { steps: number; litres: number; pages: number; workoutMinutes: number; guashaSessions: number; journalEntries: number }

export function totals(i: { logs: HabitLog[]; workouts: Workout[]; journal: JournalEntry[]; range?: DateRange }): Totals {
  const ok = (d: ISODate) => !i.range || inRange(d, i.range);
  const sum = (id: string) => i.logs.filter((l) => !l.deleted && l.habitId === id && ok(l.date)).reduce((n, l) => n + l.value, 0);
  return {
    steps: sum('steps'),
    litres: Math.round(sum('water') / 100) / 10,
    pages: sum('read'),
    workoutMinutes: i.workouts.filter((w) => !w.deleted && ok(w.date)).reduce((n, w) => n + w.minutes, 0),
    guashaSessions: i.logs.filter((l) => !l.deleted && l.habitId === 'guasha' && l.level !== 'none' && ok(l.date)).length,
    journalEntries: i.journal.filter((e) => !e.deleted && ok(e.date) && (e.answer.trim() !== '' || e.gratitude.some((g) => g.trim() !== ''))).length,
  };
}

export interface WeightPoint { date: ISODate; weight: number; avg: number }

/** 7-day moving average over the weigh-ins inside [date-6, date]. */
export function weightTrend(body: BodyEntry[]): WeightPoint[] {
  const pts = body
    .filter((b) => !b.deleted && b.weightKg !== null)
    .map((b) => ({ date: b.date, weight: b.weightKg as number }))
    .sort((a, b) => a.date.localeCompare(b.date));
  return pts.map((p, i) => {
    const win = pts.slice(0, i + 1).filter((q) => diffDays(q.date, p.date) <= 6);
    const avg = win.reduce((n, q) => n + q.weight, 0) / win.length;
    return { ...p, avg: Math.round(avg * 10) / 10 };
  });
}

export { addDays, datesBetween };
