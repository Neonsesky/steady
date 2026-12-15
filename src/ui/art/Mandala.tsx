import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { kindOf } from 'src/core/specimens';
import { reducedMotion } from 'src/ui/haptics';
import { Bloom } from './FinaleBloom';
import { leafShape } from './leafGeometry';
import {
  CX, CY, DAYS_PER_RING, RINGS, VIEW, leafPose, poseAttr,
} from './mandalaGeometry';
import { CHAPTER_TEXT_AT, FINALE_TEXT_AT, ambient, playChapter, playFinale, type Playback } from './mandalaMotion';
import { loadSpecies, tierOf } from './Species';
import type { Layer } from './species/kit';
import './species.css';
import './mandala.css';

export type MandalaPlay = { kind: 'chapter'; n: number } | { kind: 'finale' };

export interface MandalaProps {
  /** Species id for each day 1..75, or null where the day was not pressed. Shorter arrays are padded. */
  leaves: readonly (string | null)[];
  /** Rings that carry leaves (the rest are only drawn as hairline outlines). Default 5. */
  rings?: number;
  /** Rings closed with a gold hairline. Default: all of `rings`. */
  complete?: number;
  /** The heart: a closed bud, or the open flower. */
  bloom?: 'bud' | 'open';
  /** Gold tick ring, one tick a day: the finished book. */
  engraved?: boolean;
  /** Frame only the rings drawn so far, so the mandala visibly grows chapter by chapter. */
  grow?: boolean;
  size?: number | string;
  title?: string;
  class?: string;
  play?: MandalaPlay | null;
  /** Bump to replay `play`. */
  playKey?: number;
  /** Bump to jump to the final frame. */
  skipKey?: number;
  /** Fired when the headline can arrive (on time, or at once when skipped). */
  onCue?: () => void;
  onSettled?: () => void;
  svgRef?: { current: SVGSVGElement | null };
}

interface Art { id: string; layers: Layer[]; tier: number; kind: string; foil: boolean }

let counter = 0;
const n2 = (v: number) => Math.round(v * 100) / 100;

function seedDots(r: number): string {
  const c = 2 * Math.PI * r;
  const k = Math.round(c / 7);
  return `0.1 ${n2(c / k - 0.1)}`;
}

export function Mandala({
  leaves, rings = 5, complete, bloom = 'bud', engraved = false, grow = false, size = '100%', title, class: cls, play = null, playKey = 0, skipKey = 0, onCue, onSettled, svgRef,
}: MandalaProps) {
  const uid = useRef(`mdl${++counter}`).current;
  const root = useRef<SVGSVGElement | null>(null);
  const pb = useRef<Playback | null>(null);
  const cue = useRef<number | null>(null);
  const cued = useRef(false);
  const [mod, setMod] = useState<typeof import('./species/index') | null>(null);
  const closed = Math.min(5, complete ?? rings);

  useEffect(() => {
    let on = true;
    void loadSpecies().then((m) => { if (on) setMod(m); });
    return () => { on = false; };
  }, []);

  const key = leaves.join('|');
  const arts = useMemo<(Art | null)[]>(() => {
    if (!mod) return [];
    return Array.from({ length: 75 }, (_, d) => {
      const id = leaves[d];
      if (!id) return null;
      const layers = mod.layersFor(id);
      return { id, layers, tier: tierOf(id), kind: kindOf(id), foil: layers.some((l) => l.k === 'goldfill') };
    });
  }, [mod, key]);

  const fireCue = () => {
    if (cued.current) return;
    cued.current = true;
    if (cue.current !== null) { clearTimeout(cue.current); cue.current = null; }
    onCue?.();
  };

  // Choreography starts the moment the drawings exist, before the first paint of them.
  useLayoutEffect(() => {
    const svg = root.current;
    if (!play || !svg || !mod) return;
    pb.current?.cancel();
    cued.current = false;
    const reduced = reducedMotion();
    const p = play.kind === 'chapter' ? playChapter(svg, play.n, reduced) : playFinale(svg, reduced);
    pb.current = p;
    let amb: Animation[] = [];
    let alive = true;
    if (reduced) fireCue();
    else cue.current = window.setTimeout(fireCue, play.kind === 'finale' ? FINALE_TEXT_AT : CHAPTER_TEXT_AT);
    void p.done.then(() => {
      if (!alive) return;
      fireCue();
      if (play.kind === 'finale' && !reduced) amb = ambient(svg);
      onSettled?.();
    });
    return () => {
      alive = false;
      if (cue.current !== null) { clearTimeout(cue.current); cue.current = null; }
      amb.forEach((a) => a.cancel());
      p.cancel();
    };
  }, [mod, play?.kind, play && 'n' in play ? play.n : 0, playKey]);

  useEffect(() => {
    if (skipKey > 0) { pb.current?.finish(); fireCue(); }
  }, [skipKey]);

  const setRef = (el: SVGSVGElement | null) => {
    root.current = el;
    if (svgRef) svgRef.current = el;
  };

  const hasFoil = arts.some((a) => a?.foil);
  const style = typeof size === 'number' ? { width: `${size}px` } : { width: size };

  const ext = grow && rings < 5 ? RINGS[Math.max(1, rings) - 1].seeds + 18 : VIEW / 2;
  const ringNodes = RINGS.map((r) => {
    const carries = r.n <= rings;
    const closedRing = r.n <= closed;
    const echoes: preact.JSX.Element[] = [];
    const slots = Array.from({ length: DAYS_PER_RING }, (_, i) => {
      const day = (r.n - 1) * DAYS_PER_RING + i + 1;
      const art = carries ? arts[day - 1] : null;
      const pose = leafPose(r.n, i);
      if (art) {
        echoes.push(<use key={i} class="mdl__echo-leaf" href={`#${uid}-a${day}`} transform={poseAttr(leafPose(r.n, i, 'echo'), true)} />);
        return (
          <g key={i} data-leaf={i} transform={poseAttr(pose)}>
            <use href={`#${uid}-a${day}`} />
          </g>
        );
      }
      const shape = leafShape(day * 3 + r.n);
      return (
        <g key={i} data-leaf={i} data-empty="1" transform={poseAttr(pose)} class={`mdl__ghost${carries ? '' : ' mdl__ghost--future'}`}>
          <g transform="scale(2.2)">
            <path d={shape.outline} />
            <path d={shape.midrib} class="mdl__ghost-rib" />
          </g>
        </g>
      );
    });
    const body = (
      <g key={r.n} data-ring={r.n} class="mdl__ring">
        {closedRing && (
          <g class="mdl__rules" aria-hidden="true">
            <circle data-hair={r.n} class="mdl__hair" cx={CX} cy={CY} r={n2(r.hair)} pathLength="1" transform={`rotate(-90 ${CX} ${CY})`} />
            <circle data-hair={r.n} class="mdl__hair mdl__hair--fine" cx={CX} cy={CY} r={n2(r.hair + 2.7)} pathLength="1" transform={`rotate(-90 ${CX} ${CY})`} />
            <circle data-seeds={r.n} class="mdl__seeds" cx={CX} cy={CY} r={n2(r.seeds + 2)} stroke-dasharray={seedDots(r.seeds + 2)} />
          </g>
        )}
        {echoes.length > 0 && <g data-echo={r.n}>{echoes}</g>}
        <g class="mdl__leaves">{slots}</g>
      </g>
    );
    return body;
  });

  return (
    <svg
      ref={setRef}
      class={`mdl${cls ? ` ${cls}` : ''}`}
      style={style}
      viewBox={`${CX - ext} ${CY - ext} ${ext * 2} ${ext * 2}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : 'true'}
      focusable="false"
    >
      <defs>
        {hasFoil && (
          <linearGradient id={`${uid}-foil`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--gold-hi)' }} />
            <stop offset="0.5" style={{ stopColor: 'var(--gold)' }} />
            <stop offset="1" style={{ stopColor: 'var(--gold-lo)' }} />
          </linearGradient>
        )}
        {arts.map((a, d) =>
          a ? (
            <g key={d} id={`${uid}-a${d + 1}`} class={`sp sp--t${a.tier} sp--${a.kind}`} style={a.foil ? ({ '--sp-foil': `url(#${uid}-foil)` } as never) : undefined}>
              <g transform="translate(-50 -122)">
                {a.layers.map((l, i) => <path key={i} class={`sp-${l.k}`} d={l.d} />)}
              </g>
            </g>
          ) : null,
        )}
      </defs>
      <g data-spin>
        {ringNodes.slice(0, 4).filter((_, k) => !grow || k < rings)}
        <g data-ambient>
          {(!grow || rings >= 5) && ringNodes[4]}
          {engraved && (
            <circle data-ticks class="mdl__ticks" cx={CX} cy={CY} r="496" stroke-dasharray={`0.9 ${n2((2 * Math.PI * 496) / 75 - 0.9)}`} />
          )}
        </g>
        <Bloom mode={bloom === 'open' ? 'open' : play?.kind === 'finale' ? 'both' : 'bud'} />
      </g>
    </svg>
  );
}

export default Mandala;
