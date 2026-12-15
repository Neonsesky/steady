import { Leaf, Species } from 'src/ui/art';
import { SPECIALS, slotForDay } from 'src/core/specimens';
import { oursSlots } from 'src/core/specimens';
import { specimenCopy } from 'src/content/specimens';
import type { SpecimenBook } from './useSpecimens';
import type { LeafState } from 'src/ui/art';
import { chapters } from 'src/content/chapters';
import { microcopy } from 'src/content/microcopy';
import { parts, weekdayShort, weekday } from 'src/core/dates';
import { MONTH_SHORT } from './months';
import type { DayScore } from 'src/core/types';
import { fill, stateLabel } from './labels';

const LEAF_STATE: Record<DayScore['state'], LeafState> = {
  full: 'full', steady: 'steady', gentle: 'gentle', partial: 'partial', missed: 'missed', future: 'future', today: 'partial',
};

export interface HerbariumProps {
  days: DayScore[];
  todayIndex: number;
  book: SpecimenBook;
  onOpen: (s: DayScore, trigger: HTMLElement) => void;
}

function cellLabel(s: DayScore, found?: string): string {
  const p = parts(s.date);
  const base = fill(microcopy.journey.cellLabel, {
    n: s.dayIndex, weekday: weekdayShort(weekday(s.date)), date: `${p.d} ${MONTH_SHORT[p.m]}`,
    state: stateLabel(s), done: s.done + s.min, total: s.total,
  });
  const out = s.state === 'future' ? base.replace(/, \d+ of \d+ habits$/, '') : base;
  return found ? `${out}, ${fill(specimenCopy.cellFound, { name: found })}` : out;
}

export function Herbarium({ days, todayIndex, book, onOpen }: HerbariumProps) {
  const slots = oursSlots(book.catalog);
  const special = new Set([...SPECIALS.map((x) => x.day), ...slots.map((x) => x.day)]);
  return (
    <div class="herb">
      {chapters.map((ch) => {
        const row = days.filter((d) => d.dayIndex >= ch.days[0] && d.dayIndex <= ch.days[1]);
        const ahead = ch.days[0] > todayIndex;
        return (
          <section class={`herb__chapter${ahead ? ' is-ahead' : ''}`} key={ch.n} aria-label={fill(microcopy.journey.chapterRow, { n: ch.n, name: ch.name })}>
            <header class="herb__head">
              <h3 class="herb__name">{ch.name}</h3>
              <span class="herb__meta">Chapter {ch.n} · days {ch.days[0]} to {ch.days[1]}</span>
            </header>
            <ol class="herb__grid">
              {row.map((s) => {
                const got = book.collection.byDay.get(s.dayIndex)?.[0];
                const gotName = got ? book.byId.get(got.id)?.name : undefined;
                const hint = !got && special.has(s.dayIndex) && slotForDay(s.dayIndex, slots) !== null;
                return (
                <li key={s.date} style={{ '--k': s.dayIndex % 15 } as Record<string, number>}>
                  <button
                    type="button"
                    class={`cell paper-bed cell--${s.state}${s.dayIndex === todayIndex ? ' is-today' : ''}`}
                    aria-label={cellLabel(s, gotName)}
                    aria-current={s.dayIndex === todayIndex ? 'date' : undefined}
                    onClick={(e) => onOpen(s, e.currentTarget)}
                  >
                    {got ? (
                      <Species id={got.id} size={24} soft={s.state === 'gentle'} class="cell__sp" />
                    ) : (
                      <Leaf
                        state={LEAF_STATE[s.state]}
                        fill={s.state === 'today' || s.state === 'partial' ? (s.pct > 0 ? Math.max(0.15, s.pct) : 0) : undefined}
                        size={30}
                        day={s.dayIndex}
                      />
                    )}
                    <span class="cell__n num">{s.dayIndex}{hint ? <i class="cell__hint" aria-hidden="true" /> : null}</span>
                    {s.graceUsed ? (
                      <span class="cell__spare" title={microcopy.missed.graceCovered}>
                        <Leaf state="grace" size={11} day={s.dayIndex + 40} />
                      </span>
                    ) : null}
                  </button>
                </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
