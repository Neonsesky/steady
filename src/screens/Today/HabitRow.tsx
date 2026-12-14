import { microcopy } from 'src/content/microcopy';
import { Icon } from 'src/ui/icons';
import { Leaf } from 'src/ui/art';
import type { Habit, HabitLog, Level } from 'src/core/types';
import { fill, todayCopy } from './copy';
import { fmtValue } from './model';

const t = microcopy.today;

export interface HabitRowProps {
  habit: Habit;
  log: HabitLog | undefined;
  level: Level;
  /** Move counted as done by a recovery workout: the row is read-only. */
  auto?: boolean;
  onToggle: () => void;
  onOpen: () => void;
}

function subline(h: Habit, log: HabitLog | undefined, level: Level): string {
  if (h.kind === 'check') {
    if (level === 'min') return `${t.sheet.min}: ${h.minLabel}`;
    return h.fullLabel;
  }
  const v = log?.value ?? 0;
  if (v <= 0) return h.fullLabel;
  return fill(todayCopy.of, { a: fmtValue(h, v), b: fmtValue(h, h.fullTarget) });
}

export function HabitRow({ habit: h, log, level, auto, onToggle, onOpen }: HabitRowProps) {
  const leafState = level === 'full' ? 'steady' : level === 'min' ? 'partial' : 'future';
  const status = level === 'full' ? t.sheet.full : level === 'min' ? t.sheet.min : '';
  return (
    <li class={`habit habit--${level}`}>
      <button
        type="button"
        class="habit__main"
        aria-pressed={level === 'full'}
        disabled={auto}
        onClick={onToggle}
        data-habit={h.id}
      >
        <span class="habit__icon" aria-hidden="true"><Icon name={h.icon} size={22} /></span>
        <span class="habit__text">
          <span class="habit__name">{h.name}</span>
          <span class="habit__sub">{subline(h, log, level)}</span>
          {status ? <span class="visually-hidden">, {status.toLowerCase()}</span> : null}
        </span>
        <span class="habit__tick" aria-hidden="true">
          <Leaf state={leafState} size={26} day={h.order + 3} />
        </span>
      </button>
      <button
        type="button"
        class="habit__more"
        aria-label={fill(todayCopy.openHabit, { habit: h.name })}
        onClick={onOpen}
        disabled={auto}
        data-more={h.id}
      >
        <Icon name="chevron-right" size={20} />
      </button>
    </li>
  );
}
