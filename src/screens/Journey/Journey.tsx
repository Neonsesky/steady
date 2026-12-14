import { useMemo, useRef, useState } from 'preact/hooks';
import { microcopy } from 'src/content/microcopy';
import { letters as bundledLetters } from 'src/content/letters';
import type { DayScore, Letter } from 'src/core/types';
import type { Store } from 'src/data/store';
import { Herbarium } from './Herbarium';
import { LevelCard } from './LevelCard';
import { SealCabinet } from './SealCabinet';
import { LettersArchive, type LetterRow } from './Letters';
import { DaySheet } from './DaySheet';
import { LocalSheet, useLocalToast } from './local';
import './journey.css';

export interface JourneyProps { store: Store }

export function Journey({ store }: JourneyProps) {
  const progress = store.progress.value;
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [openLetter, setOpenLetter] = useState<Letter | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const toast = useLocalToast(microcopy.toast.undo);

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
    <main class="screen journey">
      <header class="screen__head">
        <h1>{microcopy.journey.title}</h1>
        <p class="screen__sub">
          {progress.finished ? microcopy.finished.title : `Day ${progress.dayIndex} of 75`} · {done} {done === 1 ? 'day' : 'days'} pressed
        </p>
      </header>

      <div class="journey__top">
        <LevelCard progress={progress} />
        <section class="herbarium" aria-labelledby="herb-h">
          <div class="section-head">
            <h2 id="herb-h">{microcopy.journey.herbarium}</h2>
            <span class="section-head__meta">Chapter {chapter} of 5</span>
          </div>
          <Herbarium
            days={progress.days}
            todayIndex={progress.finished ? 76 : progress.dayIndex}
            onOpen={(s, el) => { trigger.current = el; setOpenDay(s.date); }}
          />
        </section>
      </div>

      <SealCabinet states={progress.seals} />
      <LettersArchive rows={rows} onOpen={(l, el) => { trigger.current = el; setOpenLetter(l); }} />

      <LocalSheet open={!!score} onClose={closeDay} title="Day details">
        {score ? (
          <DaySheet
            store={store}
            score={score}
            onChanged={(msg) => toast.show(msg, () => { void store.undo(); })}
          />
        ) : null}
      </LocalSheet>

      <LocalSheet open={!!openLetter} onClose={closeLetter} title={openLetter?.title ?? 'Letter'}>
        {openLetter ? (
          <article class="letter">
            <h2 class="letter__title">{openLetter.title}</h2>
            <div class="letter__body">{openLetter.body}</div>
          </article>
        ) : null}
      </LocalSheet>
      {toast.node}
    </main>
  );
}
