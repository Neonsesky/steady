import { LineChart, type Dot, type LinePoint } from 'src/ui/charts';
import { EmptyNote } from 'src/ui/EmptyState';
import { microcopy } from 'src/content/microcopy';
import { weightTrend } from 'src/core/analytics';
import { diffDays, monthName, parts } from 'src/core/dates';
import type { BodyEntry, Settings } from 'src/core/types';
import { METRICS, fmtChange, firstAndLatest, num1, toDisplay, unitLabel, type Metric } from './units';

const P = microcopy.progress;
const NAME: Record<Metric, string> = { weightKg: P.weight, waistCm: P.waist, hipsCm: P.hips, chestCm: P.chest, armCm: P.arm, thighCm: P.thigh };
export const metricName = (m: Metric) => NAME[m];

const short = (d: string) => { const p = parts(d); return `${p.d} ${monthName(p.m).slice(0, 3)}`; };

export interface BodySectionProps { body: BodyEntry[]; units: Settings['units']; today: string; onAdd: () => void }

export function BodySection({ body, units, today, onAdd }: BodySectionProps) {
  const live = body.filter((b) => !b.deleted);
  const trend = weightTrend(live);
  const hasWeight = trend.length > 0;
  const first = trend[0];
  const rowsData = METRICS.map((m) => ({ m, ...firstAndLatest(live, m) })).filter((r) => 'first' in r && r.first) as {
    m: Metric; first: BodyEntry & Record<Metric, number>; latest: BodyEntry & Record<Metric, number>;
  }[];

  let chart = null;
  if (hasWeight && first) {
    const x = (d: string) => diffDays(first.date, d);
    const disp = (n: number) => toDisplay('weightKg', n, units);
    const avgs = trend.map((t) => disp(t.avg)), raw = trend.map((t) => disp(t.weight));
    const lo = Math.min(...avgs, ...raw), hi = Math.max(...avgs, ...raw);
    const step = hi - lo > 8 ? 2 : 1;
    const yMin = Math.floor(lo / step) * step - step, yMax = Math.ceil(hi / step) * step + step;
    const yTicks: number[] = [];
    for (let v = yMin; v <= yMax + 1e-9; v += step * (yMax - yMin > 12 ? 2 : 1)) yTicks.push(v);
    const last = trend[trend.length - 1];
    const span = Math.max(1, x(last.date));
    const pts: LinePoint[] = trend.map((t) => ({ x: x(t.date), y: disp(t.avg), label: `${short(t.date)}, 7-day average` }));
    const dots: Dot[] = trend.map((t) => ({ x: x(t.date), y: disp(t.weight) }));
    const xt = span < 3
      ? trend.map((t) => ({ x: x(t.date), label: short(t.date) }))
      : [0, 0.5, 1].map((f) => ({ x: Math.round(span * f), label: short(trend.find((t) => x(t.date) >= Math.round(span * f))?.date ?? last.date) }));
    chart = (
      <LineChart
        points={pts}
        dots={dots}
        yMin={yMin}
        yMax={yMax}
        yTicks={yTicks}
        xTicks={xt.filter((t, i, a) => a.findIndex((u) => u.x === t.x) === i)}
        accentX={x(last.date)}
        formatY={(n) => num1(n)}
        formatValue={(n) => `${num1(n)} ${unitLabel('weightKg', units)}`}
        label={`Weight, 7-day average, from ${num1(disp(first.avg))} to ${num1(disp(last.avg))} ${unitLabel('weightKg', units)} over ${trend.length} weigh-ins.`}
        caption={`${P.weight}, ${P.weightAvg}`}
        valueHeader={P.weightAvg}
        height={176}
      />
    );
  }
  void today;
  return (
    <section class="pg-sec" aria-labelledby="body-h">
      <div class="pg-sec__head">
        <h2 id="body-h">{P.body}</h2>
        <button type="button" class="pg-link" onClick={onAdd}>{P.addMeasurement}</button>
      </div>
      {!hasWeight && rowsData.length === 0 ? (
        <EmptyNote>{microcopy.empty.body}</EmptyNote>
      ) : (
        <>
          {chart ? (
            <>
              {chart}
            </>
          ) : null}
          <table class="pg-table">
            <caption class="visually-hidden">{P.body}, latest against first entry</caption>
            <thead>
              <tr><th scope="col">Measure</th><th scope="col" class="r">First</th><th scope="col" class="r">Latest</th><th scope="col" class="r">Change</th></tr>
            </thead>
            <tbody>
              {rowsData.map(({ m, first: f, latest }) => (
                <tr key={m}>
                  <th scope="row">{NAME[m]}</th>
                  <td class="r num">{num1(toDisplay(m, f[m], units))}</td>
                  <td class="r num">{num1(toDisplay(m, latest[m], units))} <span class="u">{unitLabel(m, units)}</span></td>
                  <td class="r num pg-table__chg">{f.id === latest.id ? '\u2013' : fmtChange(m, f[m], latest[m], units)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
