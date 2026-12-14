import { microcopy } from 'src/content/microcopy';
import { weekday, weekdayShort } from 'src/core/dates';
import type { DayScore } from 'src/core/types';
import { Leaf, type LeafState } from 'src/ui/art';
import { todayCopy } from './copy';

const m = microcopy.missed;

function leafFor(d: DayScore): { state: LeafState; fill?: number; label: string } {
  if (d.graceUsed) return { state: 'grace', label: m.graceCovered };
  switch (d.state) {
    case 'full': return { state: 'full', label: m.dayStateFull };
    case 'steady': return { state: 'steady', label: m.dayStateSteady };
    case 'gentle': return { state: 'gentle', label: m.dayStateGentle };
    case 'partial': return { state: 'partial', fill: d.pct, label: m.dayStatePartial };
    case 'today': return { state: 'partial', fill: d.pct, label: m.dayStatePartial };
    case 'future': return { state: 'future', label: m.dayStateFuture };
    default: return { state: 'missed', label: m.dayStateMissed };
  }
}

/** The last seven days as pressed leaves; today's leaf presses in the moment the day turns steady. */
export function Strip({ days, dayIndex, pressToday }: { days: DayScore[]; dayIndex: number; pressToday: boolean }) {
  const from = Math.max(1, dayIndex - 6);
  const slice = days.slice(from - 1, dayIndex);
  return (
    <section class="card strip" aria-label={todayCopy.stripLabel}>
      <p class="card__eyebrow">{todayCopy.stripTitle}</p>
      <ol class="strip__list">
        {slice.map((d) => {
          const l = leafFor(d);
          const isToday = d.dayIndex === dayIndex;
          const wd = weekdayShort(weekday(d.date));
          return (
            <li class={`strip__cell${isToday ? ' strip__cell--today' : ''}`} key={d.date}>
              <Leaf
                state={l.state}
                fill={l.fill}
                size={32}
                day={d.dayIndex}
                press={isToday && pressToday}
                title={`${todayCopy.dayLabel.replace('{n}', String(d.dayIndex))}, ${wd}, ${l.label}`}
              />
              <span class="strip__day" aria-hidden="true">{wd}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
