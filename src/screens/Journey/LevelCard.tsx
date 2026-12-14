import { LevelPlant } from 'src/ui/art';
import { levels } from 'src/content/levels';
import { microcopy } from 'src/content/microcopy';
import { fmtNumber } from 'src/core/dates';
import type { Progress } from 'src/core/types';
import { fill } from './labels';

export function LevelCard({ progress }: { progress: Progress }) {
  const cur = levels[progress.level];
  const next = progress.xpForNext !== null ? levels[progress.level + 1] : null;
  const span = progress.xpForNext !== null ? progress.xpIntoLevel + progress.xpForNext : progress.xpIntoLevel;
  const ratio = next && span > 0 ? Math.min(1, progress.xpIntoLevel / span) : 1;
  return (
    <section class="level card" aria-label={microcopy.journey.level}>
      <div class="level__plant">
        <LevelPlant level={progress.level} size={112} title={`${cur.name} plant`} />
      </div>
      <div class="level__body">
        <p class="level__kicker">Level {progress.level + 1} of {levels.length}</p>
        <h2 class="level__name">{cur.name}</h2>
        <p class="level__desc">{cur.description}</p>
        <div
          class="meter"
          role="progressbar"
          aria-label={`XP into ${cur.name}`}
          aria-valuemin={0}
          aria-valuemax={span || 1}
          aria-valuenow={progress.xpIntoLevel}
        >
          <span class="meter__fill" style={{ '--w': ratio } as Record<string, number>} />
        </div>
        <p class="level__xp">
          <span class="num level__xp-n">{fmtNumber(progress.xp)} XP</span>
          <span class="level__next">
            {next ? fill(microcopy.levelUp.next, { xp: fmtNumber(progress.xpForNext ?? 0), name: next.name }) : 'The last stage. Nothing left to chase.'}
          </span>
        </p>
      </div>
    </section>
  );
}
