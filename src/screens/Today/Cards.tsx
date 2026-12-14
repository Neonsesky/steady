import { BRAND } from 'src/brand';
import { microcopy } from 'src/content/microcopy';
import { focuses } from 'src/content/focuses';
import { prompts } from 'src/content/prompts';
import type { Letter, Note, Settings } from 'src/core/types';
import { Icon } from 'src/ui/icons';
import { Chip } from 'src/ui/Chip';
import { href } from 'src/app/router';
import { fill, todayCopy } from './copy';

const t = microcopy.today;

export function GentleCard({
  on,
  reason,
  onToggle,
  onReason,
}: {
  on: boolean;
  reason: string;
  onToggle: (next: boolean) => void;
  onReason: (r: 'period' | 'sick' | 'travel' | 'low' | 'rest' | '') => void;
}) {
  const reasons = microcopy.gentleReasons;
  const opts: { id: 'period' | 'sick' | 'travel' | 'low' | 'rest' | ''; label: string }[] = [
    { id: 'period', label: reasons.period },
    { id: 'sick', label: reasons.sick },
    { id: 'travel', label: reasons.travel },
    { id: 'low', label: reasons.low },
    { id: 'rest', label: reasons.rest },
    { id: '', label: reasons.none },
  ];
  return (
    <section class="card gentle" aria-labelledby="gentle-t">
      <div class="gentle__row">
        <span class="gentle__icon" aria-hidden="true"><Icon name="feather" size={22} /></span>
        <div class="gentle__text">
          <h2 class="gentle__title" id="gentle-t">{t.gentleToggle}</h2>
          <p class="gentle__help">{on ? t.gentleOn : t.gentleToggleHelp}</p>
        </div>
        <button type="button" role="switch" aria-checked={on} aria-labelledby="gentle-t" class={`switch${on ? ' switch--on' : ''}`} onClick={() => onToggle(!on)}>
          <span class="switch__knob" />
        </button>
      </div>
      {on && (
        <div class="gentle__reasons" role="group" aria-label={reasons.title}>
          <p class="gentle__sub">{reasons.title} <span>{reasons.subtitle}</span></p>
          <div class="gentle__chips">
            {opts.map((o) => (
              <Chip key={o.id || 'none'} selected={reason === o.id} onClick={() => onReason(o.id)}>{o.label}</Chip>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function FocusCard({ settings, dayIndex, done, onToggle }: { settings: Settings; dayIndex: number; done: boolean; onToggle: () => void }) {
  const week = Math.ceil(dayIndex / 7);
  const id = settings.weeklyFocus[week];
  const f = id ? focuses.find((x) => x.id === id) : undefined;
  if (!f) return null;
  return (
    <section class="card focus" aria-labelledby="focus-t">
      <p class="card__eyebrow" id="focus-t">{t.focusLabel}</p>
      <h2 class="card__title">{f.title}</h2>
      <p class="card__body">{f.why}</p>
      <div class="card__foot">
        <Chip selected={done} onClick={onToggle}>
          {done && <Icon name="check" size={16} />}
          <span>{t.focusDone}</span>
        </Chip>
      </div>
    </section>
  );
}

export function PromptCard({ dayIndex }: { dayIndex: number }) {
  const p = prompts.find((x) => x.day === dayIndex);
  if (!p) return null;
  return (
    <section class="card prompt" aria-labelledby="prompt-t">
      <p class="card__eyebrow" id="prompt-t">{t.promptCardTitle}</p>
      <p class="prompt__text">{p.text}</p>
      <div class="card__foot">
        <a class="link pressable" href={href('journal')}>
          <span>{t.promptCardCta}</span>
          <Icon name="chevron-right" size={18} />
        </a>
      </div>
    </section>
  );
}

export function NoteCard({ note, onDismiss }: { note: Note; onDismiss: () => void }) {
  return (
    <section class="card note" aria-labelledby={`note-${note.id}`}>
      <div class="note__head">
        <p class="card__eyebrow" id={`note-${note.id}`}>{fill(todayCopy.noteFrom, { name: note.from || BRAND.partnerName })}</p>
        <button type="button" class="card__x" aria-label={todayCopy.dismiss} onClick={onDismiss}><Icon name="close" size={18} /></button>
      </div>
      <p class="note__text">{note.text}</p>
    </section>
  );
}

export function LetterCard({ letter, onOpen, onDismiss }: { letter: Letter; onOpen: () => void; onDismiss: () => void }) {
  return (
    <section class="card letter-card" aria-labelledby="lc-t">
      <button type="button" class="letter-card__open" onClick={onOpen} data-letter={letter.id}>
        <span class="letter-card__icon" aria-hidden="true"><Icon name="envelope" size={24} /></span>
        <span class="letter-card__text">
          <span class="card__eyebrow" id="lc-t">{microcopy.journey.letterNew}</span>
          <span class="letter-card__title">{letter.title}</span>
        </span>
        <Icon name="chevron-right" size={20} />
      </button>
      <button type="button" class="card__x letter-card__x" aria-label={todayCopy.dismiss} onClick={onDismiss}><Icon name="close" size={18} /></button>
    </section>
  );
}
