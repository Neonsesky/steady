import { Icon } from 'src/ui/icons';
import { EmptyNote } from 'src/ui/EmptyState';
import { microcopy } from 'src/content/microcopy';
import type { Letter } from 'src/core/types';
import { fill } from './labels';

export interface LetterRow { letter: Letter; unlocked: boolean; fresh: boolean }

export function LettersArchive({ rows, onOpen }: { rows: LetterRow[]; onOpen: (l: Letter, trigger: HTMLElement) => void }) {
  const open = rows.filter((r) => r.unlocked).length;
  return (
    <section class="letters" aria-labelledby="letters-h">
      <div class="section-head">
        <h2 id="letters-h">{microcopy.journey.letters}</h2>
        <span class="section-head__meta num">{open} of {rows.length}</span>
      </div>
      {open === 0 ? <EmptyNote>{microcopy.empty.letters}</EmptyNote> : null}
      <ul class="letters__list">
        {rows.map(({ letter, unlocked, fresh }) =>
          unlocked ? (
            <li key={letter.id}>
              <button type="button" class="letter-row" onClick={(e) => onOpen(letter, e.currentTarget)}>
                <span class="letter-row__icon"><Icon name="envelope" size={22} /></span>
                <span class="letter-row__text">
                  <span class="letter-row__title">{letter.title}</span>
                  <span class="letter-row__meta">
                    {letter.kind === 'comeback' ? microcopy.journey.comebackLetter : letter.unlock_day > 75 ? 'After day 75' : `Day ${letter.unlock_day}`}
                    {fresh ? <span class="letter-row__new"> · {microcopy.journey.letterNew}</span> : null}
                  </span>
                </span>
                <Icon name="chevron-right" size={20} class="letter-row__chev" />
              </button>
            </li>
          ) : (
            <li key={letter.id} class="letter-row is-locked">
              <span class="letter-row__icon"><Icon name="lock" size={20} /></span>
              <span class="letter-row__text">
                <span class="letter-row__title">
                  {letter.kind === 'comeback'
                    ? microcopy.journey.comebackLetter
                    : letter.unlock_day > 75
                      ? 'Opens when you finish day 75'
                      : fill(microcopy.journey.letterLocked, { n: letter.unlock_day })}
                </span>
                {letter.kind === 'comeback' ? <span class="letter-row__meta">Opens when you come back</span> : null}
              </span>
            </li>
          ),
        )}
      </ul>
    </section>
  );
}
