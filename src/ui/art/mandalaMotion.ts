import {
  ECHO_OFFSET, EASE_CSS, STEP, arrivalDelay, bendFor, flightSamples, leafPose, scatterPose, swirlPose, type Pose, type Sample,
} from './mandalaGeometry';
import { CLOSED } from './FinaleBloom';

/**
 * The two pieces of choreography, as Web Animations on the nodes Mandala.tsx marks with data attributes.
 * Transform and opacity only (plus one stroke-dashoffset per gold hairline). Every animation uses the
 * house ease, nothing overshoots, and finish() lands on the exact composition the static render shows.
 */

export interface Playback {
  /** Jump to the final frame. */
  finish(): void;
  cancel(): void;
  done: Promise<void>;
}

export const CHAPTER_MS = 4500;
export const CHAPTER_TEXT_AT = 3300;
export const FINALE_MS = 10400;
export const FINALE_TEXT_AT = 8900;

const css = (p: Pose) => `translate(${p.x}px, ${p.y}px) rotate(${p.rot}deg) scale(${p.scale})`;

interface Ctx { root: SVGSVGElement; all: Animation[]; reduced: boolean }
const q = (c: Ctx, sel: string) => [...c.root.querySelectorAll<SVGElement>(sel)];

function run(c: Ctx, el: Element, frames: Keyframe[], o: KeyframeAnimationOptions): Animation {
  const a = el.animate(frames, { easing: EASE_CSS, fill: 'backwards', ...o });
  c.all.push(a);
  return a;
}

const fade = (c: Ctx, el: Element, delay: number, duration: number) =>
  run(c, el, [{ opacity: 0 }, { opacity: 1 }], { delay, duration, easing: 'ease-out' });

function draw(c: Ctx, el: Element, delay: number, duration: number) {
  run(c, el, [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { delay, duration, easing: 'cubic-bezier(.4, 0, .2, 1)' });
}

function frames(samples: Sample[], fadeBy: number): Keyframe[] {
  return samples.map(({ s, pose }) => (fadeBy <= 0
    ? { offset: s, transform: css(pose) }
    : { offset: s, transform: css(pose), opacity: Math.min(1, s / fadeBy) }));
}

function wrap(c: Ctx): Playback {
  const done = Promise.allSettled(c.all.map((a) => a.finished)).then(() => undefined);
  const cleanup = () => c.root.classList.remove('is-playing');
  void done.then(cleanup);
  return {
    done,
    finish() { c.all.forEach((a) => { try { a.finish(); } catch { /* already idle */ } }); },
    cancel() { c.all.forEach((a) => a.cancel()); cleanup(); },
  };
}

/** Reduced motion: the final composition, arrived at by opacity alone. */
function crossfade(c: Ctx, ring: number | 'all'): Playback {
  const sel = ring === 'all' ? '[data-spin]' : `[data-ring="${ring}"]`;
  q(c, sel).forEach((el) => fade(c, el, 0, 600));
  const bloom = q(c, '[data-petals]');
  bloom.forEach((el) => fade(c, el, 200, 700));
  q(c, '[data-bud]').forEach((el) => {
    if (ring === 'all') run(c, el, [{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' });
  });
  return wrap(c);
}

/** Chapter n closes: its fifteen leaves lift off the herbarium row, drift in, and the ring is drawn shut. */
export function playChapter(root: SVGSVGElement, n: number, reduced: boolean): Playback {
  const c: Ctx = { root, all: [], reduced };
  root.classList.add('is-playing');
  if (reduced) return crossfade(c, n);

  const ringEl = root.querySelector<SVGElement>(`[data-ring="${n}"]`);
  if (!ringEl) return wrap(c);
  const T0 = 900; // the leaves rest where they sit in the herbarium for a moment first

  ringEl.querySelectorAll<SVGElement>('[data-leaf]').forEach((el) => {
    const i = Number(el.dataset.leaf);
    const empty = el.dataset.empty === '1';
    if (empty) { fade(c, el, 1900 + i * 24, 700); return; }
    const a = scatterPose(n, i);
    const b = leafPose(n, i);
    fade(c, el, i * 22, 420);
    const flight = flightSamples(a, b, bendFor(n, i), 18, 0.12);
    run(c, el, frames(flight, 0), { delay: T0 + arrivalDelay(i, 40), duration: 1500, easing: 'linear', fill: 'both' });
  });

  q(c, `[data-echo="${n}"]`).forEach((el) => fade(c, el, 2500, 800));
  q(c, `[data-hair="${n}"]`).forEach((el) => draw(c, el, 2850, 1000));
  q(c, `[data-seeds="${n}"]`).forEach((el) => fade(c, el, 3350, 600));

  // Earlier rings breathe once to welcome the new one.
  for (let r = 1; r < n; r++) {
    q(c, `[data-ring="${r}"]`).forEach((el) =>
      run(c, el, [
        { transform: 'scale(1)' },
        { transform: 'scale(1.012)', offset: 0.42 },
        { transform: 'scale(1)' },
      ], { delay: 3000 + (n - r) * 80, duration: 1000 }));
  }

  // The whole mandala turns one leaf-step and settles.
  q(c, '[data-spin]').forEach((el) =>
    run(c, el, [{ transform: `rotate(${-STEP}deg)` }, { transform: 'rotate(0deg)' }], { delay: T0, duration: 3600, easing: 'cubic-bezier(.33, .1, .2, 1)', fill: 'both' }));

  return wrap(c);
}

/** The finale: five rings assemble, the engraving is drawn, the bud opens. */
export function playFinale(root: SVGSVGElement, reduced: boolean): Playback {
  const c: Ctx = { root, all: [], reduced };
  root.classList.add('is-playing');
  if (reduced) return crossfade(c, 'all');

  const RING_AT = 800;
  const ENGRAVE = 5300;
  const OPEN = 6700;

  for (let n = 1; n <= 5; n++) {
    const t0 = (n - 1) * RING_AT;
    const ringEl = root.querySelector<SVGElement>(`[data-ring="${n}"]`);
    if (!ringEl) continue;
    const dir = n % 2 ? 1 : -1;
    run(c, ringEl, [{ transform: `rotate(${dir * (11 - n)}deg)` }, { transform: 'rotate(0deg)' }], { delay: t0, duration: 1700 });
    ringEl.querySelectorAll<SVGElement>('[data-leaf]').forEach((el) => {
      const i = Number(el.dataset.leaf);
      if (el.dataset.empty === '1') { fade(c, el, t0 + 500 + i * 20, 600); return; }
      const flight = flightSamples(swirlPose(n, i), leafPose(n, i), bendFor(n, i) * -1, 18, 0.06);
      run(c, el, frames(flight, 0.3), { delay: t0 + arrivalDelay(i, 26), duration: 1200, easing: 'linear', fill: 'both' });
    });
    q(c, `[data-echo="${n}"]`).forEach((el) => fade(c, el, t0 + 1000, 700));
    q(c, `[data-hair="${n}"]`).forEach((el) => draw(c, el, ENGRAVE + (n - 1) * 240, 950));
    q(c, `[data-seeds="${n}"]`).forEach((el) => fade(c, el, ENGRAVE + (n - 1) * 240 + 500, 600));
  }
  q(c, '[data-ticks]').forEach((el) => fade(c, el, ENGRAVE + 1250, 900));

  // The bud opens, outer layer first, each petal a little out of step with its neighbours.
  q(c, '[data-bud]').forEach((el) =>
    run(c, el, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.35)' }], { delay: OPEN + 80, duration: 900, fill: 'forwards', easing: 'ease-out' }));
  q(c, '[data-petal]').forEach((el) => {
    const layer = Number(el.dataset.layer);
    const angle = Number(el.dataset.angle);
    const swirl = Number(el.dataset.swirl);
    const own = Number(el.dataset.delay);
    run(c, el, [
      { opacity: 0, transform: `rotate(${angle - swirl}deg) scale(${CLOSED.x}, ${CLOSED.y})` },
      { opacity: 1, offset: 0.22 },
      { opacity: 1, transform: `rotate(${angle}deg) scale(1, 1)` },
    ], { delay: OPEN + layer * 380 + own, duration: 1600 });
  });
  q(c, '[data-stamens]').forEach((el) =>
    run(c, el, [{ opacity: 0, transform: 'scale(0.2)' }, { opacity: 1, transform: 'scale(1)' }], { delay: OPEN + 2300, duration: 1000 }));
  q(c, '[data-pollen]').forEach((el) => {
    const dx = Number(el.dataset.dx);
    const dy = Number(el.dataset.dy);
    run(c, el, [
      { opacity: 0, transform: 'translate(0px, 0px)' },
      { opacity: 0.9, offset: 0.25 },
      { opacity: 0, transform: `translate(${dx}px, ${dy}px)` },
    ], { delay: OPEN + 2600 + Number(el.dataset.delay), duration: 2800, easing: 'cubic-bezier(.2, .6, .3, 1)', fill: 'none' });
  });

  return wrap(c);
}

/** One slow turn of the outer ring while the sheet is open; it comes to rest by itself. */
export function ambient(root: SVGSVGElement): Animation[] {
  return [...root.querySelectorAll<SVGElement>('[data-ambient]')].map((el) =>
    el.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${ECHO_OFFSET / 2}deg)` }], { duration: 20000, easing: 'cubic-bezier(.3, 0, .6, 1)', fill: 'forwards' }));
}
