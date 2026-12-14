import { microcopy } from 'src/content/microcopy';
import { fmtNumber } from 'src/core/dates';
import type { Totals as T } from 'src/core/analytics';

const P = microcopy.progress;

/** Compact figures keep a 7-digit step count on one line at 320px; full value stays in the label. */
const compact = (n: number) => (n >= 10_000_000 ? `${Math.round(n / 100_000) / 10}M` : fmtNumber(n));

export function Totals({ t }: { t: T }) {
  const items = [
    { k: P.steps, v: compact(t.steps), full: `${fmtNumber(t.steps)} steps`, u: '' },
    { k: P.litres, v: fmtNumber(t.litres), full: `${fmtNumber(t.litres)} litres`, u: 'L' },
    { k: P.pages, v: compact(t.pages), full: `${fmtNumber(t.pages)} pages`, u: '' },
    { k: P.workoutMinutes, v: compact(t.workoutMinutes), full: `${fmtNumber(t.workoutMinutes)} minutes`, u: 'min' },
  ];
  return (
    <dl class="pg-totals">
      {items.map((i) => (
        <div class="pg-totals__item" key={i.k} aria-label={`${i.k}: ${i.full}`}>
          <dt class="pg-totals__k">{i.k}</dt>
          <dd class="pg-totals__v">
            <span class="num">{i.v}</span>
            {i.u ? <span class="pg-totals__u"> {i.u}</span> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
