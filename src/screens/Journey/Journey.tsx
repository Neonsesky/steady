import { useMemo, useRef, useState } from 'preact/hooks';
import { microcopy } from 'src/content/microcopy';
import { letters as bundledLetters } from 'src/content/letters';
import type { DayScore, Letter } from 'src/core/types';
import type { Store } from 'src/data/store';
import { Herbarium } from './Herbarium';
import { LevelCard } from './LevelCard';
import { MandalaCard } from './MandalaCard';
import { SealCabinet } from './SealCabinet';
import { LettersArchive, type LetterRow } from './Letters';
import { DaySheet } from './DaySheet';
import { FieldGuide } from './FieldGuide';
import { SpecimenSheet, type SpecimenView } from './SpecimenSheet';
import { useSpecimens } from './useSpecimens';
import { specimenCopy } from 'src/content/specimens';
import { addDays } from 'src/core/dates';
import { fill } from './labels';
import type { Specimen } from 'src/core/specimens';
import { Sheet } from 'src/ui/Sheet';
import { toastUndo } from 'src/app/undo';
import './journey.css';

export interface JourneyProps { store: Store }

export function Journey({ store }: JourneyProps) {
  const progress = store.progress.value;
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [openLetter, setOpenLetter] = useState<Letter | null>(null);
  const [openSpec, setOpenSpec] = useState<SpecimenView | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const book = useSpecimens(store);
  const dateOf = (n: number) => addDays(book.startDate, n - 1);
  const viewsFor = (n: number): SpecimenView[] =>
    (book.collection.byDay.get(n) ?? []).flatMap((item) => {
      const spec = book.byId.get(item.id);
      return spec ? [{ item, spec, date: dateOf(n) }] : [];
    });
  const openCell = (s: DayScore, el: HTMLElement) => {
    trigger.current = el;
    const v = viewsFor(s.dayIndex);
    if (v.length) setOpenSpec(v[0]); else setOpenDay(s.date);
  };
  const openGuide = (sp: Specimen, el: HTMLElement) => {
    trigger.current = el;
    for (const [n, list] of book.collection.byDay) {
      const item = list.find((x) => x.id === sp.id);
      if (item) { setOpenSpec({ item, spec: sp, date: dateOf(n) }); return; }
    }
  };

  const rows = useMemo<LetterRow[]>(() => {
    const src = store.letters.value.length ? store.letters.value : bundledLetters;
    const comebacks = progress.days.filter((d) => d.comeback).length;
    const order = (l: Letter) => (l.kind === 'comeback' ? 100 + (l.comebackNumber ?? 0) : l.unlock_day > 75 ? 200 : l.unlock_day);
    return [...src]
      .sort((a, b) => order(a) - order(b))
      .map((l) => {
        const n = l.comebackNumber ?? Number(/comeback-(\d)/.exec(l.id)?.[1] ?? 0);
        const unlocked = l.kind === 'comeback' ? comebacks >= n && n > 0 : l.kind === 'finished' ? progress.finished : progress.dayIndex >= l.unlock_day;
        const fresh = unlocked && l.kind === 'milestone' && progress.dayIndex - l.unlock_day < 3;
        return { letter: l, unlocked, fresh };
      });
  }, [store.letters.value, progress]);

  const score: DayScore | undefined = openDay ? progress.days.find((d) => d.date === openDay) : undefined;
  const chapter = progress.chapter;
  const done = progress.days.filter((d) => d.state === 'full' || d.state === 'steady' || d.state === 'gentle').length;

  const closeDay = () => { setOpenDay(null); trigger.current?.focus(); };
  const closeLetter = () => { setOpenLetter(null); trigger.current?.focus(); };

  return (
    <div class="screen journey">
      <header class="screen__head">
        <h1>{microcopy.journey.title}</h1>
        <p class="screen__sub">
          {progress.finished ? microcopy.finished.title : `Day ${progress.dayIndex} of 75`} · {done} {done === 1 ? 'day' : 'days'} pressed
        </p>
      </header>

      <div class="journey__top">
        <MandalaCard store={store} />
        <LevelCard progress={progress} />
        <section class="herbarium" aria-labelledby="herb-h">
          <div class="section-head">
            <h2 id="herb-h">{microcopy.journey.herbarium}</h2>
            <span class="section-head__meta">Chapter {chapter} of 5</span>
          </div>
          <Herbarium
            days={progress.days}
            todayIndex={progress.finished ? 76 : progress.dayIndex}
            book={book}
            onOpen={openCell}
          />
          <a class="guide-link" href="#field-guide">
            {fill(specimenCopy.fieldGuideLink, { n: book.collection.found.size, total: book.catalog.length })}
          </a>
        </section>
      </div>

      <FieldGuide book={book} onOpen={openGuide} />
      <SealCabinet states={progress.seals} />
      <LettersArchive rows={rows} onOpen={(l, el) => { trigger.current = el; setOpenLetter(l); }} />

      <Sheet open={!!score} onClose={closeDay} title="Day details">
        {score ? (
          <DaySheet
            store={store}
            score={score}
            onChanged={toastUndo}
          />
        ) : null}
      </Sheet>

      <Sheet open={!!openSpec} onClose={() => { setOpenSpec(null); trigger.current?.focus(); }} title={specimenCopy.sheetTitle} tone="paper">
        {openSpec ? (
          <SpecimenSheet
            view={openSpec}
            others={viewsFor(openSpec.item.day).filter((v) => v.spec.id !== openSpec.spec.id)}
            onPick={setOpenSpec}
            onDay={() => { const d = dateOf(openSpec.item.day); setOpenSpec(null); setOpenDay(d); }}
          />
        ) : null}
      </Sheet>

      <Sheet open={!!openLetter} onClose={closeLetter} title={openLetter?.title ?? 'Letter'}>
        {openLetter ? (
          <article class="letter">
            <h2 class="letter__title">{openLetter.title}</h2>
            <div class="letter__body">{openLetter.body}</div>
          </article>
        ) : null}
      </Sheet>
    </div>
  );
}
