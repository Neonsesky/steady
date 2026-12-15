/**
 * The mandala, as numbers. One viewBox (1000 x 1000), five concentric rings, chapter 1 innermost.
 * Everything here is pure so the layout can be tested: ring radii, the 15 angles, no overlap between
 * rings, and the flight paths the leaves take on the way in. Rendering lives in Mandala.tsx,
 * timing in mandalaMotion.ts.
 */

export const VIEW = 1000;
export const CX = 500;
export const CY = 500;
export const DAYS_PER_RING = 15;
/** One leaf-step, degrees. */
export const STEP = 360 / DAYS_PER_RING;
/** A leaf plate is 100 x 130 with the stem foot at (50, 122); the leaf is about 114 long. */
export const PLATE = { w: 100, h: 130, sx: 50, sy: 122, len: 114 } as const;
/** Clear space in the middle for the bloom. */
export const BLOOM_R = 90;
/** Gap between two rings; the gold hairline and the dotted seeds sit inside it. */
export const GAP = 16;
export const OUTER_LIMIT = 486;
/** Leaf scale per ring: the richest leaves frame the mandala, so they are the largest. */
export const RING_SCALE = [0.47, 0.51, 0.55, 0.59, 0.63] as const;
export const ECHO_SCALE = 0.8;
export const ECHO_OFFSET = STEP / 2;
const GOLDEN = 0.6180339887;

export interface RingSpec {
  /** Chapter number, 1..5. */
  n: number;
  scale: number;
  /** Radius where the leaf stems start (leaf base). */
  inner: number;
  /** Radius of the leaf tips. */
  outer: number;
  mid: number;
  /** Gold hairline circle that closes the ring. */
  hair: number;
  /** Dotted seed circle between this ring and the next. */
  seeds: number;
  /** Angular offset of leaf 0, degrees clockwise from twelve o'clock. */
  offset: number;
}

function buildRings(): RingSpec[] {
  const out: RingSpec[] = [];
  let r = BLOOM_R + 12;
  RING_SCALE.forEach((scale, k) => {
    const inner = r;
    const outer = inner + PLATE.len * scale;
    out.push({
      n: k + 1,
      scale,
      inner,
      outer,
      mid: (inner + outer) / 2,
      hair: outer + 3,
      seeds: outer + 8.5,
      // Each ring turns by the golden fraction of a step, so neighbours never line up.
      offset: round(((k * STEP * GOLDEN) % STEP)),
    });
    r = outer + GAP;
  });
  return out;
}

const round = (v: number) => Math.round(v * 100) / 100;

export const RINGS: readonly RingSpec[] = buildRings();

export function ring(n: number): RingSpec {
  return RINGS[Math.min(5, Math.max(1, Math.round(n))) - 1];
}

/** Chapter (ring) of a day 1..75. */
export const ringOfDay = (day: number): number => Math.min(5, Math.max(1, Math.ceil(day / DAYS_PER_RING)));
/** Position of a day inside its ring, 0..14. */
export const indexOfDay = (day: number): number => (Math.min(75, Math.max(1, Math.round(day))) - 1) % DAYS_PER_RING;

/** The 15 leaf angles of a ring (degrees clockwise from the top). */
export function ringAngles(n: number): number[] {
  const o = ring(n).offset;
  return Array.from({ length: DAYS_PER_RING }, (_, i) => round(o + i * STEP));
}

export interface Pose { x: number; y: number; rot: number; scale: number }

const rad = (d: number) => (d * Math.PI) / 180;

/** Where a leaf rests: its stem foot on the ring's inner radius, pointing along the radius. */
export function leafPose(n: number, i: number, kind: 'main' | 'echo' = 'main'): Pose {
  const r = ring(n);
  const a = r.offset + i * STEP + (kind === 'echo' ? ECHO_OFFSET : 0);
  return {
    x: round(CX + Math.sin(rad(a)) * r.inner),
    y: round(CY - Math.cos(rad(a)) * r.inner),
    rot: round(a),
    scale: round(r.scale * (kind === 'echo' ? ECHO_SCALE : 1)),
  };
}

/** SVG transform attribute for a pose. The art inside is shifted by (-sx, -sy) so the stem foot is the origin. */
export const poseAttr = (p: Pose, flip = false): string =>
  `translate(${p.x} ${p.y}) rotate(${p.rot}) scale(${flip ? -p.scale : p.scale} ${p.scale})`;
export const poseCss = (p: Pose): string => `translate(${p.x}px, ${p.y}px) rotate(${p.rot}deg) scale(${p.scale})`;

// ---------- deterministic jitter ----------

export function jitter(seed: number): () => number {
  let a = (Math.imul(seed | 0, 2654435761) ^ 0x85ebca6b) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Chapter celebration: the whole frame turns one leaf-step at the end, so everything starts that far back. */
export const SETTLE_TURN = STEP;

export function rotatePoint(x: number, y: number, deg: number): { x: number; y: number } {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  const dx = x - CX;
  const dy = y - CY;
  return { x: round(CX + dx * c - dy * s), y: round(CY + dx * s + dy * c) };
}

/**
 * Where leaf i of a chapter lies before it flies in: a loose 5 x 3 grid, like the herbarium row on a
 * phone, a little jittered and tilted, as if just set down.
 */
export function scatterPose(n: number, i: number): Pose {
  const rnd = jitter(n * 977 + i * 31 + 7);
  const r = ring(n);
  // The view is framed on this ring (see Mandala `grow`), so the grid is sized to that frame.
  const ext = r.seeds + 18;
  const col = i % 5;
  const row = Math.floor(i / 5);
  return {
    x: round(CX + (col - 2) * ext * 0.36 + (rnd() - 0.5) * ext * 0.14),
    y: round(CY + (row - 1) * ext * 0.5 + ext * 0.06 + (rnd() - 0.5) * ext * 0.12),
    rot: round((rnd() - 0.5) * 70),
    scale: round(r.scale * (1.15 + rnd() * 0.3)),
  };
}

/** Finale: leaves arrive on a swirl from beyond the ring, already facing inward. */
export function swirlPose(n: number, i: number): Pose {
  const r = ring(n);
  const rnd = jitter(n * 613 + i * 17 + 3);
  const a = r.offset + i * STEP + 58 + rnd() * 16;
  const d = r.outer + 70 + rnd() * 26;
  return {
    x: round(CX + Math.sin(rad(a)) * d),
    y: round(CY - Math.cos(rad(a)) * d),
    rot: round(a + 40 + rnd() * 20),
    scale: round(r.scale * (1.5 + rnd() * 0.3)),
  };
}

// ---------- easing and curved flight ----------

/** CSS cubic-bezier as a function of progress, so keyframes can follow the exact house curve. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const X = (t: number) => ((ax * t + bx) * t + cx) * t;
  const Y = (t: number) => ((ay * t + by) * t + cy) * t;
  const dX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let k = 0; k < 8; k++) {
      const err = X(t) - x;
      if (Math.abs(err) < 1e-6) return Y(t);
      const d = dX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    for (let k = 0; k < 40; k++) {
      const v = X(t);
      if (Math.abs(v - x) < 1e-6) break;
      if (v < x) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return Y(t);
  };
}

/** The one house curve, cubic-bezier(.22, 1, .36, 1). */
export const EASE = cubicBezier(0.22, 1, 0.36, 1);
export const EASE_CSS = 'cubic-bezier(.22, 1, .36, 1)';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const shortest = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;

/** Control point of the flight: off to one side of the straight line, so the leaf drifts along an arc. */
export function bendPoint(a: Pose, b: Pose, bend: number): { x: number; y: number } {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return { x: mx - dy * bend, y: my + dx * bend };
}

export interface Sample { s: number; pose: Pose }

/**
 * Samples a curved flight (quadratic bezier) with the house ease applied to the whole journey.
 * Position, turn and scale share the same eased progress; the leaf lifts a touch mid-flight.
 */
export function flightSamples(a: Pose, b: Pose, bend: number, count = 16, lift = 0.1): Sample[] {
  const c = bendPoint(a, b, bend);
  const turn = shortest(a.rot, b.rot);
  const out: Sample[] = [];
  for (let k = 0; k <= count; k++) {
    const s = k / count;
    const e = EASE(s);
    const u = 1 - e;
    out.push({
      s,
      pose: {
        x: round(u * u * a.x + 2 * u * e * c.x + e * e * b.x),
        y: round(u * u * a.y + 2 * u * e * c.y + e * e * b.y),
        rot: round(a.rot + turn * e),
        scale: round(lerp(a.scale, b.scale, e) * (1 + lift * Math.sin(Math.PI * e))),
      },
    });
  }
  return out;
}

/** Leaves arrive in spiral order: day by day around the ring, a few ms apart (jittered a little so it is not a metronome). */
export function arrivalDelay(i: number, step = 40): number {
  const rnd = jitter(i * 53 + 11)();
  return Math.max(0, Math.round(i * step + (rnd - 0.5) * step * 0.5));
}

/** Which way a leaf's flight bows. The same sign for the whole ring: a slow vortex, not a scatter. */
export const bendFor = (n: number, i: number): number => 0.3 + jitter(n * 101 + i * 7)() * 0.22;

// ---------- the five ring colours, inner to outer (used by the bloom) ----------
export const CHAPTER_COLOURS = ['sage', 'blue', 'cream', 'rose', 'gold'] as const;
export type ChapterColour = (typeof CHAPTER_COLOURS)[number];

export interface PetalLayer { chapter: number; count: number; len: number; width: number; }
/** Fibonacci petal counts (21, 13, 8, 5, 3), outer layer first so it is drawn at the back. One layer per chapter. */
export const PETAL_LAYERS: readonly PetalLayer[] = [
  { chapter: 5, count: 21, len: 91, width: 18 },
  { chapter: 4, count: 13, len: 74, width: 20 },
  { chapter: 3, count: 8, len: 58, width: 21 },
  { chapter: 2, count: 5, len: 44, width: 20 },
  { chapter: 1, count: 3, len: 30, width: 17 },
];
