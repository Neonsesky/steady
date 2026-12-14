import { microcopy } from 'src/content/microcopy';
import { levelCard } from 'src/content/levels';
import { fmtNumber } from 'src/core/dates';
import type { Progress } from 'src/core/types';
import { SprigRing, type SprigLevel } from 'src/ui/art';
import { NumberTween } from 'src/ui/NumberTween';
import { fill } from './copy';

const t = microcopy.today;

export interface HeroProps {
  dayIndex: number;
  chapterName: string;
  leaves: { level: SprigLevel; label: string }[];
  done: number;
  total: number;
  xp: number;
  progress: Progress;
  /** One quiet line: steady-day message, missed-day welcome, comeback. */
  message: string;
}

export function Hero({ dayIndex, chapterName, leaves, done, total, xp, progress, message }: HeroProps) {
  const spare = progress.grace === 1 ? t.graceLineOne : fill(t.graceLine, { n: progress.grace });
  const band = progress.xpForNext;
  const pct = band ? Math.min(100, Math.round((progress.xpIntoLevel / band) * 100)) : 100;
  return (
    <header class="hero">
      <h1 class="hero__title">
        <span class="num hero__day">Day {dayIndex}</span>
        <span class="hero__sep"> · </span>
        <span class="hero__chapter">{chapterName}</span>
      </h1>

      <div class="ring" role="group" aria-label={fill(t.ringLabel, { done, total })}>
        <SprigRing leaves={leaves} size={288} class="ring__art" title={fill(t.ringLabel, { done, total })} />
        <div class="ring__centre" aria-hidden="true">
          <span class="ring__count num"><NumberTween value={done} /></span>
          <span class="ring__of">of {total} done</span>
        </div>
      </div>
      <p class="hero__xp" aria-label={fill(t.xpLine, { xp: `+${fmtNumber(xp)}` })}>
        <NumberTween value={xp} format={(n) => fill(t.xpLine, { xp: `+${fmtNumber(n)}` })} />
      </p>

      <p class="hero__message" aria-live="polite">{message || '\u00a0'}</p>

      <ul class="status" aria-label="Days pressed, rhythm and spare leaves">
        <li>{progress.pressed === 1 ? t.pressedLineOne : fill(t.pressedLine, { n: progress.pressed })}</li>
        <li>{fill(t.rhythmLine, { n: progress.streak })}</li>
        <li>{spare}</li>
        <li>{progress.levelName}</li>
      </ul>
      <div class="level" role="img" aria-label={progress.levelName}>
        <div class="level__bar"><span style={{ width: `${pct}%` }} /></div>
        <p class="level__line">
          {band
            ? fill(levelCard.xpLine, { xp: fmtNumber(progress.xpIntoLevel), next: fmtNumber(band) })
            : fill(levelCard.maxLine, { xp: fmtNumber(progress.xp) })}
        </p>
      </div>
    </header>
  );
}
