import { microcopy } from 'src/content/microcopy';
import type { Completion } from 'src/core/analytics';
import type { Period } from './useRange';

const P = microcopy.progress;
const periodWord: Record<Period, string> = { week: 'week', month: 'month', all: 'all' };

export function Headline({ c, period }: { c: Completion; period: Period }) {
  const delta = c.delta;
  let line: string | null = null;
  if (period !== 'all') {
    if (delta === null || delta === undefined) line = period === 'week' ? microcopy.weekReview.vsLastFirst : 'First stretch to compare';
    else if (delta === 0) line = `Level with last ${periodWord[period]}`;
    else line = P.vsLast.replace('{delta}', `${delta > 0 ? '+' : '\u2212'}${Math.abs(delta)} points`).replace('{period}', periodWord[period]);
  } else {
    line = `Across ${c.counted} ${c.counted === 1 ? 'day' : 'days'}`;
  }
  return (
    <div class="pg-head">
      <p class="pg-head__label">{P.completion}</p>
      {c.pct === null ? (
        <p class="pg-head__empty">{microcopy.empty.progress}</p>
      ) : (
        <>
          <p class="pg-head__value" aria-label={`${c.pct} percent`}>
            <span class="num">{c.pct}</span>
            <span class="pg-head__pct">%</span>
          </p>
          <p class={`pg-head__delta${delta && delta > 0 ? ' is-up' : ''}`}>{line}</p>
        </>
      )}
    </div>
  );
}
