import { useEffect, useRef } from 'preact/hooks';
import { Species } from 'src/ui/art';
import { rarityWord, specimenCopy as c } from 'src/content/specimens';
import { loveNotes } from 'src/content/loveNotes';
import { fmtLong } from 'src/core/dates';
import { loveNoteFor, type Collected, type Specimen } from 'src/core/specimens';
import { fill } from './labels';

const SEEN_KEY = 'steady.specimens.seen';
const readSeen = (): string[] => {
  try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as string[]; } catch { return []; }
};
export const wasSeen = (id: string) => readSeen().includes(id);
const markSeen = (id: string) => {
  try { localStorage.setItem(SEEN_KEY, JSON.stringify([...new Set([...readSeen(), id])])); } catch { /* private mode */ }
};

export interface SpecimenView { item: Collected; spec: Specimen; date: string }

/** A pressed specimen on paper: plate, names, rarity, a line from Nirsh, and when it was pressed. */
export function SpecimenSheet({ view, others, onPick, onDay }: {
  view: SpecimenView;
  others: SpecimenView[];
  onPick: (v: SpecimenView) => void;
  onDay: () => void;
}) {
  const { item, spec, date } = view;
  const rare = spec.rarity === 'very-rare';
  const first = useRef(rare && !wasSeen(spec.id));
  useEffect(() => { first.current = rare && !wasSeen(spec.id); if (rare) markSeen(spec.id); }, [spec.id]);
  const sheen = rare && first.current;
  return (
    <article class={`spec spec--${spec.rarity}`} data-specimen={spec.id}>
      <div class="spec__plate paper-bed">
        <Species key={spec.id} id={spec.id} size={168} plate sheen={sheen} press title={`${spec.name}, pressed leaf`} />
      </div>
      <header class="spec__head">
        <p class={`spec__rarity spec__rarity--${spec.rarity}`}>
          {rarityWord[spec.rarity]}
          {item.waited ? <span> · {c.waited}</span> : null}
        </p>
        <h2 class="spec__name">{spec.name}</h2>
        {spec.latin ? <p class="spec__latin">{spec.latin}</p> : null}
      </header>
      {rare ? <p class="spec__rare">{c.rareOneLine}</p> : null}
      <p class="spec__desc">{spec.description}</p>
      <figure class="spec__note">
        <figcaption class="spec__note-h">{c.fromNirsh}</figcaption>
        <p class="spec__note-text">{loveNoteFor(item.day, loveNotes)}</p>
      </figure>
      <p class="spec__when num">
        {item.waited ? fill(c.waitedLine, { n: item.fromDay }) + ' ' : ''}
        {fill(c.pressedOn, { n: item.day, date: fmtLong(date) })}
      </p>
      {others.length > 0 ? (
        <section class="spec__more" aria-label={c.alsoPressed}>
          <p class="spec__more-h">{c.alsoPressed}</p>
          <ul class="spec__more-list">
            {others.map((o) => (
              <li key={o.spec.id}>
                <button type="button" class="spec__chip" onClick={() => onPick(o)} aria-label={`${o.spec.name}, ${rarityWord[o.spec.rarity]}`}>
                  <Species id={o.spec.id} size={26} />
                  <span>{o.spec.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <button type="button" class="btn btn--secondary btn--block spec__day" onClick={onDay}>{c.dayDetails}</button>
    </article>
  );
}
