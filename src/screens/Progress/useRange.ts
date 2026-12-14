import { datesBetween, addDays, type DateRange } from 'src/core/dates';
import type { Settings } from 'src/core/types';

export type Period = 'week' | 'month' | 'all';

/**
 * The date window each Progress tab measures. Deliberately NOT clipped to day 1:
 * core compares it with the equal-length window before it, and clipping would compare a short week with a short week.
 */
export function periodRange(period: Period, today: string, start: string | null, _weekStartsOn?: Settings["weekStartsOn"]): DateRange {
  // Week is the last seven days, not the calendar week: on a Monday a calendar week would be empty.
  if (period === 'week') return { start: addDays(today, -6), end: today };
  if (period === 'month') return { start: addDays(today, -29), end: today };
  return { start: start ?? today, end: today };
}

export const rangeDates = (r: DateRange) => datesBetween(r.start, r.end);
