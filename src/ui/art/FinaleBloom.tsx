import { CX, CY, PETAL_LAYERS, jitter, type PetalLayer } from './mandalaGeometry';

/**
 * The flower at the heart of the mandala, and the bud it starts as.
 * Five petal layers, Fibonacci counts (3, 5, 8, 13, 21), one per chapter: the inner layer carries the
 * first chapter's sage, the outer layer the last chapter's gold. Pure geometry here; the unfurling is
 * timed in mandalaMotion.ts, which finds the nodes through their data attributes.
 */

const f = (n: number) => Math.round(n * 100) / 100;

/** A petal pointing up from the origin: slim base, fullest at about 60%, soft point. */
export function petalPath(len: number, w: number): string {
  return (
    `M0 0C${f(w * 0.5)} ${f(-len * 0.1)} ${f(w * 1.18)} ${f(-len * 0.52)} ${f(w * 0.14)} ${f(-len * 0.96)}` +
    `Q0 ${f(-len * 1.03)} ${f(-w * 0.14)} ${f(-len * 0.96)}` +
    `C${f(-w * 1.18)} ${f(-len * 0.52)} ${f(-w * 0.5)} ${f(-len * 0.1)} 0 0Z` +
    `M0 ${f(-len * 0.1)}L0 ${f(-len * 0.74)}`
  );
}

export interface PetalPlacement { layer: number; i: number; angle: number; swirl: number; delay: number }

/** Where every petal sits (degrees clockwise from the top) and how far it turns while opening. */
export function petalPlacements(): PetalPlacement[] {
  const out: PetalPlacement[] = [];
  PETAL_LAYERS.forEach((L, layer) => {
    const rnd = jitter(layer * 211 + 5);
    const step = 360 / L.count;
    const base = layer % 2 ? step / 2 : 0;
    for (let i = 0; i < L.count; i++) {
      out.push({
        layer,
        i,
        angle: f(base + i * step + (rnd() - 0.5) * step * 0.08),
        swirl: f(10 + rnd() * 12),
        delay: Math.round(rnd() * 300),
      });
    }
  });
  return out;
}

const PLACEMENTS = petalPlacements();

/** Stamens on the golden angle, so they never line up. */
export function stamens(): { x: number; y: number; r: number }[] {
  const out: { x: number; y: number; r: number }[] = [];
  for (let k = 0; k < 21; k++) {
    const a = (k * 137.5077 * Math.PI) / 180;
    const r = 8 + 20 * Math.sqrt((k + 0.5) / 21);
    out.push({ x: f(Math.sin(a) * r), y: f(-Math.cos(a) * r), r: f(2 + (k % 3) * 0.4) });
  }
  return out;
}
const STAMENS = stamens();

/** Pollen: a few specks that drift off once. Positions are the drift targets. */
export function pollen(): { x0: number; y0: number; dx: number; dy: number; r: number; delay: number }[] {
  const rnd = jitter(4242);
  return Array.from({ length: 12 }, (_, k) => {
    const a = rnd() * Math.PI * 2;
    const d0 = 8 + rnd() * 16;
    return {
      x0: f(Math.sin(a) * d0),
      y0: f(-Math.cos(a) * d0),
      dx: f(Math.sin(a) * (50 + rnd() * 60) + (rnd() - 0.5) * 24),
      dy: f(-Math.cos(a) * (40 + rnd() * 50) - 26 - rnd() * 40),
      r: f(1 + rnd() * 1.1),
      delay: Math.round(k * 90 + rnd() * 220),
    };
  });
}
const POLLEN = pollen();
export const POLLEN_COUNT = POLLEN.length;

export type BloomMode = 'bud' | 'open' | 'both';

/** Closed state of a petal: narrow and short, standing up. Used by the motion as its first keyframe. */
export const CLOSED = { x: 0.2, y: 0.16 } as const;

export function Bud() {
  // Five sepals folded round a small teardrop. Sage, never gold: gold is the finale's.
  return (
    <g class="mdl-bud" data-bud>
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} class="mdl-bud__sepal" transform={`rotate(${a})`} d={petalPath(54, 17)} />
      ))}
      {[36, 108, 180, 252, 324].map((a) => (
        <path key={a} class="mdl-bud__sepal mdl-bud__sepal--front" transform={`rotate(${a})`} d={petalPath(44, 14)} />
      ))}
      <path class="mdl-bud__tip" d={petalPath(24, 9)} />
    </g>
  );
}

export function Bloom({ mode }: { mode: BloomMode }) {
  const open = mode !== 'bud';
  const bud = mode !== 'open';
  return (
    <g class="mdl-bloom" transform={`translate(${CX} ${CY})`}>
      {open && (
        <g data-petals>
          {PETAL_LAYERS.map((L: PetalLayer, layer) => (
            <g key={layer} class={`mdl-layer mdl-layer--${L.chapter}`} data-layer={layer}>
              {PLACEMENTS.filter((p) => p.layer === layer).map((p) => (
                <path
                  key={p.i}
                  class="mdl-petal"
                  data-petal
                  data-layer={layer}
                  data-angle={p.angle}
                  data-swirl={p.swirl}
                  data-delay={p.delay}
                  transform={`rotate(${p.angle})`}
                  d={petalPath(L.len, L.width)}
                />
              ))}
            </g>
          ))}
          <g data-stamens class="mdl-stamens">
            {STAMENS.map((s, k) => (
              <g key={k}>
                <line x1="0" y1="0" x2={s.x} y2={s.y} />
                <circle cx={s.x} cy={s.y} r={s.r} />
              </g>
            ))}
          </g>
          <g class="mdl-pollen" aria-hidden="true">
            {POLLEN.map((p, k) => (
              <circle key={k} data-pollen data-dx={p.dx} data-dy={p.dy} data-delay={p.delay} cx={p.x0} cy={p.y0} r={p.r} />
            ))}
          </g>
        </g>
      )}
      {bud && <Bud />}
    </g>
  );
}
