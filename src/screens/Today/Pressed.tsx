import { Species } from 'src/ui/art';
import { loveNotes } from 'src/content/loveNotes';
import { specimenCopy as c } from 'src/content/specimens';
import { loveNoteFor, type Specimen } from 'src/core/specimens';
import { fill } from './copy';

/** The day-complete moment: today's leaf, pressed, with a line from Nirsh under it. */
export function PressedToday({ spec, day, fresh }: { spec: Specimen; day: number; fresh: boolean }) {
  const rare = spec.rarity === 'very-rare';
  return (
    <section class={`pressed${rare ? ' pressed--rare' : ''}`} aria-labelledby="pressed-h" data-pressed={spec.id}>
      <div class="pressed__plate paper-bed">
        <Species key={spec.id} id={spec.id} size={72} plate press={fresh} sheen={fresh && rare} />
      </div>
      <div class="pressed__text">
        <h2 class="pressed__name" id="pressed-h">{fill(c.todayPressed, { name: spec.name })}</h2>
        {rare ? <p class="pressed__rare">{c.rareOne}</p> : null}
        <p class="pressed__note">{loveNoteFor(day, loveNotes)}</p>
        <p class="pressed__sign">Nirsh</p>
      </div>
    </section>
  );
}
