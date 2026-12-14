import type { BodyEntry, Settings } from 'src/core/types';

export type Units = Settings['units'];
export type Metric = 'weightKg' | 'waistCm' | 'hipsCm' | 'chestCm' | 'armCm' | 'thighCm';

const KG_PER_LB = 0.45359237;
const CM_PER_IN = 2.54;

export const isWeight = (m: Metric) => m === 'weightKg';
export const unitLabel = (m: Metric, u: Units) => (isWeight(m) ? (u === 'metric' ? 'kg' : 'lb') : u === 'metric' ? 'cm' : 'in');

export const toDisplay = (m: Metric, v: number, u: Units) =>
  u === 'metric' ? v : isWeight(m) ? v / KG_PER_LB : v / CM_PER_IN;
export const toStored = (m: Metric, v: number, u: Units) =>
  u === 'metric' ? v : isWeight(m) ? v * KG_PER_LB : v * CM_PER_IN;

const round1 = (n: number) => Math.round(n * 10) / 10;
export const num1 = (n: number) => round1(n).toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 1 });

/** "72.4 kg", "159.6 lb", "74 cm". */
export const fmtMetric = (m: Metric, v: number, u: Units) => `${num1(toDisplay(m, v, u))} ${unitLabel(m, u)}`;

/** Signed change, with a real minus sign: "-1.8 kg", "+0.4 in", "no change". */
export function fmtChange(m: Metric, from: number, to: number, u: Units): string {
  const d = round1(toDisplay(m, to, u)) - round1(toDisplay(m, from, u));
  const r = round1(d);
  if (r === 0) return 'No change';
  return `${r < 0 ? '\u2212' : '+'}${num1(Math.abs(r))} ${unitLabel(m, u)}`;
}

export const METRICS: Metric[] = ['weightKg', 'waistCm', 'hipsCm', 'chestCm', 'armCm', 'thighCm'];

export const firstAndLatest = (rows: BodyEntry[], m: Metric): { first: BodyEntry & Record<Metric, number>; latest: BodyEntry & Record<Metric, number> } | null => {
  const have = rows.filter((r) => !r.deleted && r[m] !== null).sort((a, b) => a.date.localeCompare(b.date)) as (BodyEntry & Record<Metric, number>)[];
  return have.length ? { first: have[0], latest: have[have.length - 1] } : null;
};
