import type { ISODate } from './types';

// Pure Y-M-D maths via UTC-noon epoch days: no local-time Date in the arithmetic, so DST can't shift a day.
const DAY = 86400000;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const pad = (n: number) => String(n).padStart(2, '0');

function toEpochDay(d: ISODate): number {
  const [y, m, day] = d.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, day, 12) / DAY);
}
function fromEpochDay(n: number): ISODate {
  const dt = new Date(n * DAY);
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

export interface DateRange { start: ISODate; end: ISODate }

export function fmtISO(y: number, m0: number, d: number): ISODate {
  return `${y}-${pad(m0 + 1)}-${pad(d)}`;
}

export function isValidISO(d: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && fromEpochDay(toEpochDay(d)) === d;
}

/** The LOCAL calendar date of a Date (never the UTC one). */
export function toISODate(n: Date): ISODate {
  return fmtISO(n.getFullYear(), n.getMonth(), n.getDate());
}

/** Local calendar date today. */
export function today(): ISODate {
  return toISODate(new Date());
}

export function addDays(d: ISODate, n: number): ISODate {
  return fromEpochDay(toEpochDay(d) + n);
}

/** b minus a, in whole days. */
export function diffDays(a: ISODate, b: ISODate): number {
  return toEpochDay(b) - toEpochDay(a);
}

/** 0 = Sunday. */
export function weekday(d: ISODate): number {
  return (((toEpochDay(d) + 4) % 7) + 7) % 7; // 1970-01-01 was a Thursday
}

export function parts(d: ISODate): { y: number; m: number; d: number } {
  const [y, m, day] = d.split('-').map(Number);
  return { y, m: m - 1, d: day };
}

/** Day number of `date` within a challenge that began on `start`, clamped to 1..75. */
export function dayIndexFor(start: ISODate, date: ISODate): number {
  return Math.min(75, Math.max(1, diffDays(start, date) + 1));
}

/** The week containing `d`. weekStartsOn: 0 Sun, 1 Mon. */
export function weekRange(d: ISODate, weekStartsOn: 0 | 1 = 1): DateRange {
  const start = addDays(d, -((weekday(d) - weekStartsOn + 7) % 7));
  return { start, end: addDays(start, 6) };
}

/** The range of equal length immediately before `r`. Whole calendar months step back a month. */
export function previousRange(r: DateRange): DateRange {
  const a = parts(r.start), b = parts(r.end);
  const wholeMonth = a.d === 1 && a.y === b.y && a.m === b.m && fromEpochDay(toEpochDay(r.end) + 1).endsWith('-01');
  if (wholeMonth) {
    const py = a.m === 0 ? a.y - 1 : a.y, pm = a.m === 0 ? 11 : a.m - 1;
    return { start: fmtISO(py, pm, 1), end: addDays(r.start, -1) };
  }
  const len = diffDays(r.start, r.end) + 1;
  return { start: addDays(r.start, -len), end: addDays(r.start, -1) };
}

/** Inclusive list of dates. */
export function datesBetween(a: ISODate, b: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let n = toEpochDay(a), e = toEpochDay(b); n <= e; n++) out.push(fromEpochDay(n));
  return out;
}

export const inRange = (d: ISODate, r: DateRange) => d >= r.start && d <= r.end;

export function fmtShort(d: ISODate): string {
  const p = parts(d);
  return `${MONTHS[p.m].slice(0, 3)} ${p.d}`;
}

export function fmtLong(d: ISODate): string {
  const p = parts(d);
  return `${WEEKDAYS[weekday(d)]} ${p.d} ${MONTHS[p.m]}`;
}

export const monthName = (m0: number) => MONTHS[m0];
export const weekdayShort = (w: number) => WEEKDAYS[w];

/** 1234567 → "1,234,567" */
export function fmtNumber(n: number): string {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** minutes → "7 h 30 m", "7 h", "45 m" */
export function fmtDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60), r = m % 60;
  if (h === 0) return `${r} m`;
  return r === 0 ? `${h} h` : `${h} h ${r} m`;
}

/** ml → "2.5 L" */
export function fmtLitres(ml: number): string {
  return `${Number((ml / 1000).toFixed(2))} L`;
}

export const fmtSteps = (n: number) => `${fmtNumber(n)} steps`;
