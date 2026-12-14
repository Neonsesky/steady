import { Icon } from 'src/ui/icons';
import { microcopy } from 'src/content/microcopy';
import { activeHabits } from 'src/core/score';
import { diffDays, fmtLong } from 'src/core/dates';
import type { DayScore, Level } from 'src/core/types';
import type { Store } from 'src/data/store';
import { LocalSegmented } from './local';
import { formatHabitValue, plural, stateLabel } from './labels';

const RECOVERY = ['mobility', 'stretch', 'walk', 'yoga'];

export interface DaySheetProps {
  store: Store;
  score: DayScore;
  onChanged: (message: string) => void;
}

/** One day's habits. Writes go through store.logHabit / setGentle only; scoring stays in core. */
export function DaySheet({ store, score, onChanged }: DaySheetProps) {
  const date = score.date;
  const today = store.today.value;
  const live = store.progress.value.days.find((d) => d.date === date) ?? score;
  const future = live.state === 'future';
  const gentle = store.days.value.find((d) => d.date === date && !d.deleted)?.gentle ?? false;
  const recovery = store.workouts.value.some((w) => !w.deleted && w.date === date && RECOVERY.includes(w.type));
  const habits = activeHabits(store.habits.value, gentle, gentle && recovery);
  const logOf = (id: string) => store.logs.value.find((l) => l.id === `${date}:${id}` && !l.deleted);
  const older = diffDays(date, today) > 3;

  const setLevel = async (id: string, level: Level) => {
    const h = store.habits.value.find((x) => x.id === id);
    if (!h) return;
    const cur = logOf(id);
    const value = level === 'none' ? 0 : level === 'full' ? Math.max(h.fullTarget, cur && cur.level === 'full' ? cur.value : 0) : h.minTarget;
    await store.logHabit(date, id, value, level);
    onChanged(level === 'none' ? microcopy.toast.cleared.replace('{habit}', h.name) : level === 'min' ? microcopy.toast.loggedMin.replace('{habit}', h.name) : microcopy.toast.logged.replace('{habit}', h.name));
  };

  return (
    <div class="daysheet">
      <header class="daysheet__head">
        <p class="daysheet__day num">Day {live.dayIndex}</p>
        <h2 class="daysheet__date">{fmtLong(date)}</h2>
        <p class="daysheet__state">
          <span class={`state-dot state-dot--${live.state}`} aria-hidden="true" />
          {stateLabel(live)}
          {!future && live.xp > 0 ? <span class="daysheet__xp num"> · {live.xp} XP</span> : null}
        </p>
      </header>

      {future ? (
        <p class="daysheet__note">{microcopy.missed.dayStateFuture}. This leaf opens on {fmtLong(date)}.</p>
      ) : (
        <>
          <div class="daysheet__gentle">
            <div class="daysheet__gentle-text">
              <span class="daysheet__gentle-title"><Icon name="feather" size={18} /> {microcopy.today.gentleToggle}</span>
              <span class="daysheet__gentle-help">{microcopy.today.gentleToggleHelp}</span>
            </div>
            <button
              type="button"
              class={`switch${gentle ? ' is-on' : ''}`}
              role="switch"
              aria-checked={gentle}
              aria-label={`${microcopy.today.gentleToggle} for ${fmtLong(date)}`}
              onClick={async () => { await store.setGentle(date, !gentle); onChanged(gentle ? microcopy.toast.gentleOff : microcopy.toast.gentleOn); }}
            >
              <span class="switch__knob" />
            </button>
          </div>

          <ul class="daysheet__list">
            {habits.map((h) => {
              const l = logOf(h.id);
              const lv: Level = l?.level ?? 'none';
              const val = l && lv !== 'none' ? formatHabitValue(h, l.value) : '';
              return (
                <li class="drow" key={h.id}>
                  <div class="drow__top">
                    <span class="drow__icon"><Icon name={h.icon} size={22} /></span>
                    <span class="drow__name">{h.name}</span>
                    <span class="drow__val num">{lv === 'none' ? '' : val || (lv === 'min' ? microcopy.today.sheet.min : microcopy.today.sheet.full)}</span>
                  </div>
                  <LocalSegmented<Level>
                    label={`${h.name} on ${fmtLong(date)}`}
                    value={lv}
                    options={[
                      { value: 'full', label: microcopy.today.sheet.full },
                      { value: 'min', label: microcopy.today.sheet.min },
                      { value: 'none', label: microcopy.today.sheet.none },
                    ]}
                    onChange={(v) => setLevel(h.id, v)}
                  />
                </li>
              );
            })}
          </ul>
          <p class="daysheet__note">
            {plural(live.done + live.min, 'habit', 'habits')} of {live.total} logged.
            {older ? ` ${microcopy.missed.editOld}` : ''}
          </p>
        </>
      )}
    </div>
  );
}
