import { Seal } from 'src/ui/art';
import { EmptyNote } from 'src/ui/EmptyState';
import { seals as sealCopy } from 'src/content/seals';
import { microcopy } from 'src/content/microcopy';
import { parts } from 'src/core/dates';
import type { SealState } from 'src/core/types';
import { fill } from './labels';
import { MONTH_SHORT } from './months';

const fmtEarned = (iso: string) => {
  const p = parts(iso);
  return `${p.d} ${MONTH_SHORT[p.m]} ${p.y}`;
};

export function SealCabinet({ states }: { states: SealState[] }) {
  const byId = new Map(states.map((s) => [s.id, s]));
  const earned = states.filter((s) => s.earned).length;
  return (
    <section class="seals" aria-labelledby="seals-h">
      <div class="section-head">
        <h2 id="seals-h">{microcopy.journey.seals}</h2>
        <span class="section-head__meta num">{earned} of {sealCopy.length}</span>
      </div>
      {earned === 0 ? <EmptyNote>{microcopy.empty.seals}</EmptyNote> : null}
      <ul class="seals__grid">
        {sealCopy.map((c) => {
          const s = byId.get(c.id);
          const got = !!s?.earned;
          const pct = Math.round((s?.progress ?? 0) * 100);
          return (
            <li key={c.id} class={`seal-tile${got ? ' is-earned' : ' is-locked'}`}>
              <Seal id={c.id} earned={got} size={84} title={got ? `${c.name}, earned` : `${c.name}, locked`} />
              <h3 class="seal-tile__name">{c.name}</h3>
              {got ? (
                <>
                  {s?.earnedOn ? <p class="seal-tile__date">{fill(microcopy.journey.sealEarnedOn, { date: fmtEarned(s.earnedOn) })}</p> : null}
                  <p class="seal-tile__text">{c.story}</p>
                </>
              ) : (
                <>
                  <p class="seal-tile__text">{c.hint}</p>
                  <div class="seal-tile__prog" role="progressbar" aria-label={`${c.name} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
                    <span class="meter">
                      <span class="meter__fill" style={{ '--w': pct / 100 } as Record<string, number>} />
                    </span>
                    <span class="seal-tile__pct num">{fill(microcopy.journey.sealProgress, { pct })}</span>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
