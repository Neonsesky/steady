import { describe, expect, it, vi, afterEach } from 'vitest';
import { addDays, dayIndexFor, datesBetween, diffDays, fmtDuration, fmtLitres, fmtLong, fmtNumber, fmtShort, fmtSteps, isValidISO, previousRange, today, toISODate, weekRange, weekday } from 'src/core/dates';

afterEach(() => vi.useRealTimers());

describe('dates', () => {
  it('addDays crosses month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
  it('addDays is not shifted by DST changes', () => {
    expect(addDays('2026-03-07', 2)).toBe('2026-03-09');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26');
  });
  it('diffDays is b minus a in whole days', () => {
    expect(diffDays('2026-01-01', '2026-03-16')).toBe(74);
    expect(diffDays('2026-03-16', '2026-01-01')).toBe(-74);
    expect(diffDays('2026-03-28', '2026-03-30')).toBe(2);
  });
  it('weekday: 0 is Sunday', () => {
    expect(weekday('2026-12-13')).toBe(0);
    expect(weekday('2026-12-14')).toBe(1);
  });
  it('toISODate uses LOCAL calendar parts, so a late-evening Date is still that day', () => {
    expect(toISODate(new Date(2026, 2, 1, 23, 59, 59))).toBe('2026-03-01');
    expect(toISODate(new Date(2026, 2, 2, 0, 0, 1))).toBe('2026-03-02');
  });
  it('today() follows the local clock across midnight', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 9, 23, 59, 30));
    expect(today()).toBe('2026-06-09');
    vi.setSystemTime(new Date(2026, 5, 10, 0, 0, 30));
    expect(today()).toBe('2026-06-10');
  });
  it('isValidISO rejects impossible dates', () => {
    expect(isValidISO('2026-02-29')).toBe(false);
    expect(isValidISO('2026-02-28')).toBe(true);
    expect(isValidISO('26-2-8')).toBe(false);
  });
  it('dayIndexFor is 1-based and clamped to 1..75', () => {
    expect(dayIndexFor('2026-03-01', '2026-03-01')).toBe(1);
    expect(dayIndexFor('2026-03-01', '2026-03-15')).toBe(15);
    expect(dayIndexFor('2026-03-01', '2026-02-20')).toBe(1);
    expect(dayIndexFor('2026-03-01', '2026-06-30')).toBe(75);
  });
  it('weekRange honours weekStartsOn', () => {
    expect(weekRange('2026-12-16', 1)).toEqual({ start: '2026-12-14', end: '2026-12-20' });
    expect(weekRange('2026-12-16', 0)).toEqual({ start: '2026-12-13', end: '2026-12-19' });
    expect(weekRange('2026-12-13', 1)).toEqual({ start: '2026-12-07', end: '2026-12-13' });
  });
  it('previousRange shifts back by its own length', () => {
    expect(previousRange({ start: '2026-12-14', end: '2026-12-20' })).toEqual({ start: '2026-12-07', end: '2026-12-13' });
    expect(previousRange({ start: '2026-12-01', end: '2026-12-30' })).toEqual({ start: '2026-11-01', end: '2026-11-30' });
  });
  it('datesBetween is inclusive', () => {
    expect(datesBetween('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(datesBetween('2026-12-02', '2026-12-01')).toEqual([]);
  });
  it('formats use the one house format', () => {
    expect(fmtDuration(450)).toBe('7 h 30 m');
    expect(fmtDuration(420)).toBe('7 h');
    expect(fmtDuration(45)).toBe('45 m');
    expect(fmtLitres(2500)).toBe('2.5 L');
    expect(fmtLitres(2000)).toBe('2 L');
    expect(fmtSteps(10000)).toBe('10,000 steps');
    expect(fmtNumber(1234567)).toBe('1,234,567');
    expect(fmtShort('2026-12-09')).toBe('Dec 9');
    expect(fmtLong('2026-12-09')).toBe('Wed 9 December');
  });
});
