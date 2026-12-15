import { useState } from 'preact/hooks';
import { Species } from 'src/ui/art';
import { chapters } from 'src/content/chapters';
import { rarityWord, specimenCopy as c } from 'src/content/specimens';
import { fill } from './labels';
import type { Specimen } from 'src/core/specimens';
import type { SpecimenBook } from './useSpecimens';

type Filter = 'all' | 1 | 2 | 3 | 4 | 5 | 'rare' | 'ours';

const matches = (s: Specimen, f: Filter) =>
  f === 'all' ? true : f === 'rare' ? s.kind === 'special' : f === 'ours' ? s.kind === 'ours' : s.chapter === f;

/** Every leaf the book can hold. Found ones are drawn; the rest are debossed silhouettes with a hint. */
export function FieldGuide({ book, onOpen }: { book: SpecimenBook; onOpen: (s: Specimen, trigger: HTMLElement) => void }) {
  const [f, setF] = useState<Filter>('all');
  const { catalog, collection } = book;
  const shown = catalog.filter((s) => matches(s, f));
  const found = catalog.filter((s) => collection.found.has(s.id)).length;
  const options: { v: Filter; label: string }[] = [
    { v: 'all', label: c.filterAll },
    ...chapters.map((ch) => ({ v: ch.n as Filter, label: ch.name })),
    { v: 'rare', label: c.filterSpecial },
    { v: 'ours', label: c.filterOurs },
  ];
  return (
    <section class="guide" aria-labelledby="guide-h" id="field-guide">
      <div class="section-head">
        <h2 id="guide-h">{c.fieldGuideTitle}</h2>
        <span class="section-head__meta num" data-testid="guide-count">{fill(c.foundCount, { n: found, total: catalog.length })}</span>
      </div>
      <p class="guide__help">{c.fieldGuideHelp}</p>
      <div class="guide__filters" role="group" aria-label="Filter by chapter">
        {options.map((o) => (
          <button key={String(o.v)} type="button" class={`chip${f === o.v ? ' chip--on' : ''}`} aria-pressed={f === o.v} onClick={() => setF(o.v)}>{o.label}</button>
        ))}
      </div>
      <ul class="guide__grid">
        {shown.map((s) => {
          const got = collection.found.has(s.id);
          const hint = s.kind === 'ours' ? c.unfoundOursHint
            : s.kind === 'special' ? c.unfoundSpecial
            : fill(c.unfoundHint, { n: s.chapter ?? 1, name: chapters[(s.chapter ?? 1) - 1].name });
          return (
            <li key={s.id}>
              <button
                type="button"
                class={`gcard${got ? ' is-found' : ' is-ghost'}`}
                disabled={!got}
                aria-label={got || s.kind === 'ours' ? undefined : `Not found yet. ${hint}`}
                data-found={got ? '1' : '0'}
                onClick={(e) => onOpen(s, e.currentTarget)}
              >
                <span class="gcard__art"><Species id={s.id} size={52} ghost={!got} /></span>
                <span class="gcard__name">{got ? s.name : s.kind === 'ours' ? c.unfoundOurs : c.unfoundName}</span>
                <span class="gcard__meta">{got ? rarityWord[s.rarity] : hint}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p class="guide__footer" data-testid="guide-footer">{c.guideFooter}</p>
    </section>
  );
}
