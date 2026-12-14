import { useRef } from 'preact/hooks';
import { BRAND } from 'src/brand';
import type { Letter } from 'src/core/types';
import { Button } from 'src/ui/Button';
import { Sheet } from 'src/ui/Sheet';
import { fill, todayCopy } from './copy';

export interface LetterSheetProps {
  letter: Letter | null;
  onClose: () => void;
}

/** A letter reads like paper: warm sheet, serif title, generous measure. */
export function LetterSheet({ letter, onClose }: LetterSheetProps) {
  const last = useRef<Letter | null>(letter);
  if (letter) last.current = letter;
  const l = letter ?? last.current;
  return (
    <Sheet open={!!letter} onClose={onClose} label={l?.title ?? 'Letter'} tone="paper" class="letter">
      {l && (
        <article class="letter__paper">
          <p class="letter__from">{fill(todayCopy.letterFrom, { name: BRAND.partnerName })}</p>
          <h2 class="letter__title">{l.title}</h2>
          {l.body.split(/\n{2,}/).map((para, i) => (
            <p class="letter__p" key={i}>{para}</p>
          ))}
          <div class="letter__close">
            <Button variant="secondary" block onClick={onClose} data-autofocus>{todayCopy.letterClose}</Button>
          </div>
        </article>
      )}
    </Sheet>
  );
}
