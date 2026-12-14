import { LineChart, type LinePoint, type Tick } from 'src/ui/charts';
import { microcopy } from 'src/content/microcopy';
import { datesBetween, fmtNumber, monthName, parts, weekday, weekdayShort, type DateRange } from 'src/core/dates';
import type { DayScore } from 'src/core/types';
import type { Period } from './useRange';

const short = (d: string) => { const p = parts(d); return `${p.d} ${monthName(p.m).slice(0, 3)}`; };
const long = (d: string) => `${weekdayShort(weekday(d))} ${short(d)}`;

export interface MainChartProps { scores: DayScore[]; range: DateRange; period: Period; today: string }

export function MainChart({ scores, range, period, today }: MainChartProps) {
  const byDate = new Map(scores.map((s) => [s.date, s]));
  const dates = datesBetween(range.start, range.end);
  const points: LinePoint[] = dates.map((d, i) => {
    const s = byDate.get(d);
    const live = s && s.state !== 'future';
    return { x: i, y: live ? Math.round(s.pct * 100) : null, label: long(d) + (s && s.state !== 'future' ? `, day ${s.dayIndex}` : '') };
  });
  const todayX = dates.indexOf(today);

  const ticks: Tick[] = [];
  if (period === 'week') dates.forEach((d, i) => ticks.push({ x: i, label: weekdayShort(weekday(d)).slice(0, 3) }));
  else {
    const want = period === 'month' ? 4 : 5;
    const n = dates.length;
    for (let k = 0; k <= want; k++) {
      const i = Math.round(((n - 1) * k) / want);
      if (!ticks.some((t) => t.x === i)) ticks.push({ x: i, label: period === 'all' ? `Day ${byDate.get(dates[i])?.dayIndex ?? i + 1}` : short(dates[i]) });
    }
  }
  const real = points.filter((p) => p.y !== null);
  const avg = real.length ? Math.round(real.reduce((n, p) => n + (p.y as number), 0) / real.length) : 0;
  return (
    <LineChart
      points={points}
      yMin={0}
      yMax={100}
      yTicks={[0, 50, 100]}
      xTicks={ticks}
      accentX={todayX >= 0 ? todayX : undefined}
      formatY={(n) => `${fmtNumber(n)}%`}
      label={`Daily completion, ${short(range.start)} to ${short(range.end)}. ${real.length} days logged, average ${avg} percent.`}
      caption={microcopy.progress.chartTableCaption}
      valueHeader="Completion"
    />
  );
}
