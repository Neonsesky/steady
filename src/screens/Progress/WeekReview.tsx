import { useState } from 'preact/hooks';
import { Button } from 'src/ui/Button';
import { focuses } from 'src/content/focuses';
import { microcopy } from 'src/content/microcopy';
import type { Completion, HabitConsistency } from 'src/core/analytics';
import type { Progress } from 'src/core/types';

const W = microcopy.weekReview;

export interface ReviewData {
  week: number;
  completion: Completion;
  steady: number;
  best: HabitConsistency | null;
  nudge: HabitConsistency | null;
  spare: number;
}

export function WeekBanner({ week, onOpen, picked }: { week: number; onOpen: () => void; picked: boolean }) {
  return (
    <button type="button" class="pg-banner" onClick={onOpen}>
      <span class="pg-banner__text">
        <span class="pg-banner__title">{W.title.replace('{n}', String(week))}</span>
        <span class="pg-banner__sub">{picked ? 'Focus picked. You can change it.' : W.pickFocus}</span>
      </span>
      <span class="pg-banner__cta">Open</span>
    </button>
  );
}

/** Three options from the habit that most needs a nudge, topped up from the rest so there are always three. */
export function focusOptions(nudge: HabitConsistency | null) {
  const pool = nudge ? focuses.filter((f) => f.habit === nudge.habitId) : [];
  const rest = focuses.filter((f) => !pool.includes(f));
  return [...pool, ...rest].slice(0, 3);
}

export interface WeekReviewProps {
  data: ReviewData;
  current: string | undefined;
  onSave: (focusId: string | null) => Promise<void> | void;
  progress: Progress;
}

export function WeekReview({ data, current, onSave }: WeekReviewProps) {
  const [sel, setSel] = useState<string | null>(current ?? null);
  const opts = focusOptions(data.nudge);
  const c = data.completion;
  const d = c.delta;
  return (
    <div class="wr">
      <h2 class="wr__title">{W.title.replace('{n}', String(data.week))}</h2>
      <p class="wr__intro">{W.intro}</p>
      <dl class="wr__nums">
        <div><dt>{W.completion}</dt><dd class="num">{c.pct === null ? '\u2013' : `${c.pct}%`}</dd></div>
        <div><dt>Steady days</dt><dd class="num">{data.steady}</dd></div>
        <div><dt>Spare leaves</dt><dd class="num">{data.spare}</dd></div>
      </dl>
      <p class="wr__delta">{d === null || d === undefined ? W.vsLastFirst : d === 0 ? 'Level with last week' : W.vsLast.replace('{delta}', `${d > 0 ? '+' : '\u2212'}${Math.abs(d)} points`)}</p>
      <dl class="wr__habits">
        {data.best ? <div><dt>{W.bestHabit}</dt><dd>{data.best.name} <span class="num wr__pct">{Math.round(data.best.pct)}%</span></dd></div> : null}
        {data.nudge ? <div><dt>{W.nudgeHabit}</dt><dd>{data.nudge.name} <span class="num wr__pct">{Math.round(data.nudge.pct)}%</span></dd></div> : null}
      </dl>
      {data.nudge ? <p class="wr__text">{W.nudgeText.replace('{habit}', data.nudge.name)}</p> : null}
      <h3 class="wr__h">{W.pickFocus}</h3>
      <p class="wr__text">{W.pickFocusHelp}</p>
      <div class="wr__opts" role="radiogroup" aria-label={W.pickFocus}>
        {opts.map((f) => (
          <button key={f.id} type="button" role="radio" aria-checked={sel === f.id} class={`wr__opt${sel === f.id ? ' is-on' : ''}`} onClick={() => setSel(f.id)}>
            <span class="wr__opt-title">{f.title}</span>
            <span class="wr__opt-why">{f.why}</span>
          </button>
        ))}
        <button type="button" role="radio" aria-checked={sel === null} class={`wr__opt wr__opt--skip${sel === null ? ' is-on' : ''}`} onClick={() => setSel(null)}>
          <span class="wr__opt-title">{W.skipFocus}</span>
        </button>
      </div>
      <Button class="wr__save" onClick={() => void onSave(sel)}>{W.done}</Button>
    </div>
  );
}
