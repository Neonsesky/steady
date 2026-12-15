import { useEffect, useState } from 'preact/hooks';
import { BRAND } from 'src/brand';
import { chapters } from 'src/content/chapters';
import { letters as bundled } from 'src/content/letters';
import { levels } from 'src/content/levels';
import { microcopy } from 'src/content/microcopy';
import { seals } from 'src/content/seals';
import { fmtLong } from 'src/core/dates';
import type { Progress } from 'src/core/types';
import { LetterSheet } from 'src/screens/Today/LetterSheet';
import { markSeen } from 'src/screens/Today/letters';
import { fill } from 'src/screens/Today/copy';
import { LevelPlant, Seal } from 'src/ui/art';
import { Button } from 'src/ui/Button';
import { haptic } from 'src/ui/haptics';
import { Sheet } from 'src/ui/Sheet';
import { toastUndo } from './undo';
import { store } from './store';
import type { Moment } from './momentLogic';
import './moments.css';

const t = microcopy;

function LevelBody({ level, onClose }: { level: number; onClose: () => void }) {
  const copy = levels[Math.min(level, levels.length - 1)];
  const [draw, setDraw] = useState(0);
  // Let the sheet rise first, then draw the specimen in once.
  useEffect(() => { const id = setTimeout(() => setDraw(1), 380); return () => clearTimeout(id); }, []);
  return (
    <div class="moment">
      <div class="moment__art moment__art--plant"><LevelPlant level={level} size={176} draw={draw} title={copy.name} /></div>
      <p class="moment__kicker">{t.levelUp.title}</p>
      <h2 class="moment__title">{copy.sheet.title}</h2>
      <p class="moment__body">{copy.sheet.body}</p>
      <Button size="lg" block onClick={onClose} data-autofocus>{copy.sheet.button}</Button>
    </div>
  );
}

function SealsBody({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  if (ids.length === 1) return <SealBody id={ids[0]} onClose={onClose} />;
  return (
    <div class="moment">
      <p class="moment__kicker">{fill(t.sealMoment.kickerMany, { n: ids.length })}</p>
      <ul class="moment__seals">
        {ids.map((id) => {
          const copy = seals.find((s) => s.id === id);
          return (
            <li key={id}>
              <Seal id={id} size={72} title={copy?.name ?? id} />
              <span class="moment__seal-text">
                <strong>{copy?.name ?? id}</strong>
                <span>{copy?.story}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <Button size="lg" block onClick={onClose} data-autofocus>{t.sealMoment.cta}</Button>
    </div>
  );
}

function SealBody({ id, onClose }: { id: string; onClose: () => void }) {
  const copy = seals.find((s) => s.id === id);
  const earned = store.progress.value.seals.find((s) => s.id === id)?.earnedOn;
  return (
    <div class="moment">
      <div class="moment__art"><Seal id={id} size={168} stamp title={copy?.name ?? id} /></div>
      <p class="moment__kicker">{t.sealMoment.kicker}</p>
      <h2 class="moment__title">{copy?.name ?? id}</h2>
      <p class="moment__body">{copy?.story}</p>
      {earned ? <p class="moment__meta">{fill(t.journey.sealEarnedOn, { date: fmtLong(earned) })}</p> : null}
      <Button size="lg" block onClick={onClose} data-autofocus>{t.sealMoment.cta}</Button>
    </div>
  );
}

function ChapterBody({ n, onClose }: { n: number; onClose: () => void }) {
  const ch = chapters.find((c) => c.n === n) ?? chapters[0];
  const next = chapters.find((c) => c.n === n + 1);
  const [answers, setAnswers] = useState<string[]>(['', '', '']);
  const any = answers.some((a) => a.trim());
  const save = async () => {
    const answer = ch.review.map((q, i) => (answers[i].trim() ? `${q}\n${answers[i].trim()}` : '')).filter(Boolean).join('\n\n');
    await store.saveJournal({ date: store.today.value, promptId: `chapter-${n}-review`, answer, gratitude: ['', '', ''] });
    toastUndo(t.chapterReview.saved);
    onClose();
  };
  return (
    <div class="moment moment--form">
      <p class="moment__kicker">{fill(t.chapterReview.title, { n })}</p>
      <h2 class="moment__title">{ch.name}</h2>
      {next ? <p class="moment__body">{next.intro[0]}</p> : null}
      <div class="moment__qs">
        {ch.review.map((q, i) => (
          <label class="field" key={q}>
            <span class="field__label">{q}</span>
            <textarea
              class="input input--area"
              rows={3}
              value={answers[i]}
              onInput={(e) => { const a = [...answers]; a[i] = (e.currentTarget as HTMLTextAreaElement).value; setAnswers(a); }}
            />
          </label>
        ))}
      </div>
      <div class="moment__actions">
        <Button size="lg" block disabled={!any} onClick={() => void save()}>{t.chapterReview.cta}</Button>
        <Button variant="ghost" block onClick={onClose}>{next ? fill(t.chapterReview.next, { n: next.n }) : t.finished.archive}</Button>
      </div>
    </div>
  );
}

function ComebackBody({ number, onClose }: { number: number; onClose: () => void }) {
  const all = store.letters.value.length ? store.letters.value : bundled;
  const letter = all.find((l) => l.kind === 'comeback' && l.comebackNumber === number) ?? null;
  const [reading, setReading] = useState(false);
  return (
    <div class="moment">
      <p class="moment__kicker">{fill(t.comeback.banner, { name: store.settings.value.name || BRAND.userNickname })}</p>
      <h2 class="moment__title">{t.toast.comeback}</h2>
      <p class="moment__body">{t.comeback.body}</p>
      <p class="moment__meta">{t.comeback.xpLine}</p>
      <div class="moment__actions">
        {letter ? <Button size="lg" block onClick={() => setReading(true)} data-autofocus>{t.comeback.cta}</Button> : null}
        <Button variant={letter ? 'ghost' : 'primary'} size={letter ? 'md' : 'lg'} block onClick={onClose}>{t.comeback.later}</Button>
      </div>
      <LetterSheet letter={reading ? letter : null} onClose={() => { if (letter) markSeen(letter.id); setReading(false); onClose(); }} />
    </div>
  );
}

export default function MomentSheet({ moment, onClose }: { moment: Exclude<Moment, { kind: 'finale' }>; progress?: Progress; onClose: () => void }) {
  const [open, setOpen] = useState(true);
  useEffect(() => { haptic.steady(); }, []);
  const close = () => { setOpen(false); setTimeout(onClose, 240); };
  const label = moment.kind === 'seal' ? (moment.ids.length > 1 ? fill(t.sealMoment.kickerMany, { n: moment.ids.length }) : t.toast.sealEarned.replace('{name}', seals.find((s) => s.id === moment.ids[0])?.name ?? ''))
    : moment.kind === 'level' ? levels[Math.min(moment.level, levels.length - 1)].sheet.title
    : moment.kind === 'chapter' ? fill(t.chapterReview.title, { n: moment.n })
    : t.toast.comeback;
  return (
    <Sheet open={open} onClose={close} label={label} class={`sheet--moment sheet--${moment.kind}`}>
      {moment.kind === 'level' && <LevelBody level={moment.level} onClose={close} />}
      {moment.kind === 'seal' && <SealsBody ids={moment.ids} onClose={close} />}
      {moment.kind === 'chapter' && <ChapterBody n={moment.n} onClose={close} />}
      {moment.kind === 'comeback' && <ComebackBody number={moment.number} onClose={close} />}
    </Sheet>
  );
}
