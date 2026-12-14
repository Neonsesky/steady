import { fmtDuration, fmtLitres, fmtNumber } from 'src/core/dates';
import type { DayScore, DayState, Habit } from 'src/core/types';
import { microcopy } from 'src/content/microcopy';

const m = microcopy.missed;

export const STATE_LABEL: Record<DayState, string> = {
  full: m.dayStateFull,
  steady: m.dayStateSteady,
  gentle: m.dayStateGentle,
  partial: m.dayStatePartial,
  missed: m.dayStateMissed,
  future: m.dayStateFuture,
  today: 'Today',
};

export function stateLabel(s: DayScore): string {
  return s.graceUsed ? `${STATE_LABEL[s.state]}, covered by a spare leaf` : STATE_LABEL[s.state];
}

/** One format per unit: "2.5 L", "10,000 steps", "7 h 30 m". */
export function formatHabitValue(h: Habit, value: number): string {
  if (h.kind === 'volume') return fmtLitres(value);
  if (h.kind === 'duration') return h.id === 'sleep' ? fmtDuration(value) : `${fmtNumber(value)} min`;
  if (h.kind === 'count') return `${fmtNumber(value)} ${h.unit}`.trim();
  return '';
}

export const fill = (tpl: string, vars: Record<string, string | number>) =>
  tpl.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));

/** Level-aware plural for the few counts shown on this screen. */
export const plural = (n: number, one: string, many: string) => `${fmtNumber(n)} ${n === 1 ? one : many}`;
