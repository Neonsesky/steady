/**
 * Drawing kit for the pressed specimens. Everything is computed, so the source stays small and
 * every species stays a little asymmetric. A species is a list of layers; the renderer maps each
 * layer kind to a token-coloured class. Plate space is 100 x 130, stems start near (50, 122).
 */

export type Pt = [number, number];

export type Kind =
  | 'fill' // body of the leaf: translucent sage
  | 'shade' // one half of a leaf, a second tone so it reads as pressed, not flat
  | 'edge' // outline
  | 'vein' // primary veins
  | 'fine' // secondary and tertiary veins
  | 'stem'
  | 'gold' // thin foil line
  | 'goldfill' // foil fill
  | 'rose' // muted blush
  | 'rose2' // deeper blush
  | 'blue' // dusty cornflower
  | 'cream' // paper white petals
  | 'core' // gold flower centre
  | 'gvein' // darker gold vein, for foil leaves
  | 'silver'
  | 'dark' // deep sage ink: berries, seeds, blotches
  | 'dot' // gold speck
  // Just-ours extras
  | 'goldhammer' | 'ink' | 'inkshade' | 'shine' | 'shinefine' | 'ring' | 'white' | 'rim' | 'rimfine'
  | 'page' | 'rule' | 'margin' | 'hole' | 'doodle' | 'patch' | 'patchshadow' | 'thread' | 'stitch' | 'teal' | 'fur';

export interface Layer { k: Kind; d: string }

export const f = (n: number): string => {
  const r = Math.round(n * 10) / 10;
  return Object.is(r, -0) ? '0' : String(r);
};
const P = (p: Pt) => `${f(p[0])} ${f(p[1])}`;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerpPt = (a: Pt, b: Pt, t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const rad = (deg: number) => (deg * Math.PI) / 180;

export function rng(seed: number): () => number {
  let a = (Math.imul(seed | 0, 2654435761) ^ 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth Catmull-Rom through points, as bezier commands (current point must already be pts[0]). */
export function curve(pts: Pt[]): string {
  if (pts.length < 2) return '';
  let d = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${P(c1)} ${P(c2)} ${P(p2)}`;
  }
  return d;
}
export const line = (pts: Pt[]) => pts.slice(1).map((p) => `L${P(p)}`).join('');
export const open = (pts: Pt[]) => `M${P(pts[0])}${curve(pts)}`;
export const poly = (pts: Pt[], close = true) => `M${P(pts[0])}${line(pts)}${close ? 'Z' : ''}`;
export const seg = (a: Pt, b: Pt) => `M${P(a)}L${P(b)}`;
export const quad = (a: Pt, c: Pt, b: Pt) => `M${P(a)}Q${P(c)} ${P(b)}`;
export const circle = (c: Pt, r: number) => `M${f(c[0] - r)} ${f(c[1])}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
export const ellipse = (c: Pt, rx: number, ry: number, angle = 0): string => {
  const pts: Pt[] = [];
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * Math.PI * 2;
    const x = Math.cos(t) * rx;
    const y = Math.sin(t) * ry;
    pts.push([c[0] + x * Math.cos(rad(angle)) - y * Math.sin(rad(angle)), c[1] + x * Math.sin(rad(angle)) + y * Math.cos(rad(angle))]);
  }
  return closed(pts);
};
export function closed(pts: Pt[]): string {
  const n = pts.length;
  let d = `M${P(pts[0])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${P(c1)} ${P(c2)} ${P(p2)}`;
  }
  return d + 'Z';
}

/** Local (u across, v along) to plate space. angle 0 points up, positive turns clockwise. */
export function place(origin: Pt, angle: number, scale = 1) {
  const c = Math.cos(rad(angle));
  const s = Math.sin(rad(angle));
  return (u: number, v: number): Pt => [origin[0] + (u * c + v * s) * scale, origin[1] + (u * s - v * c) * scale];
}

// ---------- blades ----------

export interface BladeOpts {
  len: number;
  wid: number;
  /** Where the blade is widest, 0..1 from the base. */
  peak?: number;
  /** Pointiness: above 1 sharper tip and base, below 1 blunter. */
  q?: number;
  /** Sideways curve of the axis at the tip. */
  bend?: number;
  /** Right and left width factors. */
  right?: number;
  left?: number;
  /** Serration: count and depth as a fraction of the width. */
  teeth?: number;
  depth?: number;
  /** Blunt base: fraction of the width kept at the base. */
  baseW?: number;
  /** Dip at the tip, in length units (heart-shaped leaflets). */
  notch?: number;
  /** Extra width wobble for hand-pressed asymmetry, 0..1. */
  wobble?: number;
  seed?: number;
  /** Extra width multiplier along the blade, for lobes. */
  mod?: (t: number, side: 1 | -1) => number;
}

export interface Blade {
  outline: string;
  half: (side: 1 | -1) => string;
  mid: (t: number) => Pt;
  edge: (t: number, side: 1 | -1) => Pt;
  midrib: (from?: number, to?: number) => string;
  /** Axis direction in plate space at t (unit vector). */
  dir: (t: number) => Pt;
  len: number;
  wid: number;
  tip: Pt;
  base: Pt;
  at: (u: number, v: number) => Pt;
}

export function blade(o: BladeOpts, origin: Pt, angle = 0, scale = 1): Blade {
  const { len, wid } = o;
  const peak = o.peak ?? 0.42;
  const q = o.q ?? 1;
  const bend = o.bend ?? 0;
  const R = (o.right ?? 1) * wid * 0.5;
  const L = (o.left ?? 1) * wid * 0.5;
  const pw = Math.log(0.5) / Math.log(peak);
  const rand = rng(o.seed ?? 1);
  const wob = o.wobble ?? 0.05;
  const phase = rand() * 6;
  const prof = (t: number) => {
    const base = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(Math.min(1, Math.max(0, t)), pw))), q);
    return Math.max(base, (o.baseW ?? 0) * Math.max(0, 1 - t * 5) * (1 - t));
  };
  const w = (t: number, side: 1 | -1) => (side === 1 ? R : L) * prof(t) * (1 + wob * Math.sin(phase + t * 9 + (side === 1 ? 0 : 2))) * (o.mod ? o.mod(t, side) : 1);
  const to = place(origin, angle, scale);
  const uc = (t: number) => bend * t * t;
  const at = (u: number, v: number) => to(u, v);
  const mid = (t: number) => to(uc(t), len * t);
  const edge = (t: number, side: 1 | -1) => to(uc(t) + side * w(t, side), len * t - (o.notch && t > 0.9 ? 0 : 0));
  const dir = (t: number): Pt => {
    const a = mid(Math.max(0, t - 0.02));
    const b = mid(Math.min(1, t + 0.02));
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    return [dx / l, dy / l];
  };

  const N = o.mod ? 56 : 22;
  const sideAt = (side: 1 | -1): Pt[] => {
    const pts: Pt[] = [];
    if (o.teeth) {
      const k = o.teeth;
      const depth = o.depth ?? 0.12;
      for (let i = 0; i < k; i++) {
        const t0 = (i + 0.08) / k;
        const t1 = (i + 0.82) / k;
        const t2 = (i + 1) / k;
        const a = Math.min(1, t0);
        const b = Math.min(1, t1);
        const wv = 1 - depth;
        pts.push(to(uc(a) + side * w(a, side) * wv, len * a));
        pts.push(to(uc(b) + side * w(b, side) * 1.02, len * b));
        if (i === k - 1) pts.push(to(uc(t2), len * t2));
      }
      return pts;
    }
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      pts.push(to(uc(t) + side * w(t, side), len * t));
    }
    return pts;
  };
  const rightPts = sideAt(1);
  const leftPts = sideAt(-1);
  const base = mid(0);
  const tip = o.notch ? to(uc(1), len - o.notch) : mid(1);
  const rp = [base, ...rightPts, tip];
  const lp = [tip, ...[...leftPts].reverse(), base];
  const tooth = !!o.teeth;
  let outline: string;
  if (o.notch) {
    // Heart-shaped tip: both shoulders rise, the tip dips between them.
    const tipTop = (side: 1 | -1) => to(uc(1) + side * wid * 0.17, len);
    const r2 = [base, ...rightPts.filter((_, i) => i < rightPts.length - 2), tipTop(1)];
    const l2 = [tipTop(-1), ...[...leftPts.filter((_, i) => i < leftPts.length - 2)].reverse(), base];
    outline = `M${P(base)}${curve(r2)}Q${P(to(uc(1) + wid * 0.07, len * 0.99))} ${P(tip)}Q${P(to(uc(1) - wid * 0.07, len * 0.99))} ${P(tipTop(-1))}${curve(l2)}Z`;
  } else if (tooth) {
    outline = `M${P(rp[0])}${line(rp)}${line(lp)}Z`;
  } else {
    outline = `M${P(base)}${curve(rp)}${curve(lp)}Z`;
  }
  const half = (side: 1 | -1) => {
    const pts = (side === 1 ? rp : [...lp].reverse()).slice();
    const m: Pt[] = [];
    for (let i = 0; i <= 10; i++) m.push(mid(1 - i / 10));
    return tooth ? `M${P(pts[0])}${line(pts)}${line(m)}Z` : `M${P(pts[0])}${curve(pts)}${line(m)}Z`;
  };
  const midrib = (a = 0, b = 0.94) => {
    const pts: Pt[] = [];
    for (let i = 0; i <= 6; i++) pts.push(mid(lerp(a, b, i / 6)));
    return open(pts);
  };
  return { outline, half, mid, edge, midrib, dir, len, wid, tip, base, at };
}

export interface VeinOpts {
  from?: number;
  to?: number;
  /** How far along the blade each vein climbs before it reaches the edge. */
  climb?: number;
  /** 0..1, how close to the edge the vein runs. */
  reach?: number;
  bow?: number;
  /** Only this side (1 right, -1 left). */
  side?: 1 | -1;
}
export interface Vein { a: Pt; c: Pt; b: Pt }
export const veinPath = (v: Vein) => quad(v.a, v.c, v.b);
export const veinAt = (v: Vein, t: number): Pt => {
  const m = 1 - t;
  return [m * m * v.a[0] + 2 * m * t * v.c[0] + t * t * v.b[0], m * m * v.a[1] + 2 * m * t * v.c[1] + t * t * v.b[1]];
};

/** Pinnate veins, a pair at each step along the midrib. */
export function pinnate(b: Blade, pairs: number, o: VeinOpts = {}): Vein[] {
  const from = o.from ?? 0.16;
  const to = o.to ?? 0.74;
  const climb = o.climb ?? 0.17;
  const reach = o.reach ?? 0.8;
  const bow = o.bow ?? 0.05;
  const out: Vein[] = [];
  for (let i = 0; i < pairs; i++) {
    const t = pairs === 1 ? from : lerp(from, to, i / (pairs - 1));
    const t2 = Math.min(0.98, t + climb);
    for (const side of [1, -1] as const) {
      if (o.side && o.side !== side) continue;
      const a = b.mid(t);
      const m2 = b.mid(t2);
      const e = b.edge(t2, side);
      const end = lerpPt(m2, e, reach);
      const d = b.dir(t);
      const c: Pt = [lerp(a[0], end[0], 0.55) + d[0] * b.len * bow, lerp(a[1], end[1], 0.55) + d[1] * b.len * bow];
      out.push({ a, c, b: end });
    }
  }
  return out;
}

/** Small branches off each vein, angled toward the tip. */
export function veinlets(veins: Vein[], at: number[] = [0.4, 0.7], len = 0.34, spread = 0.55): string {
  let d = '';
  for (const v of veins) {
    const tan = (t: number): Pt => {
      const a = veinAt(v, Math.max(0, t - 0.02));
      const b = veinAt(v, Math.min(1, t + 0.02));
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    };
    const L = Math.hypot(v.b[0] - v.a[0], v.b[1] - v.a[1]);
    for (const t of at) {
      const p = veinAt(v, t);
      const tg = tan(t);
      for (const s of [1, -1]) {
        const ang = s * spread;
        const dx = tg[0] * Math.cos(ang) - tg[1] * Math.sin(ang);
        const dy = tg[0] * Math.sin(ang) + tg[1] * Math.cos(ang);
        d += seg(p, [p[0] + dx * L * len, p[1] + dy * L * len]);
      }
    }
  }
  return d;
}

/** Fine cross-veins between neighbouring veins on the same side: the net you see against light. */
export function mesh(veins: Vein[], steps = [0.3, 0.5, 0.7]): string {
  let d = '';
  for (let i = 0; i + 2 < veins.length; i += 1) {
    const a = veins[i];
    const b = veins[i + 2];
    for (const t of steps) {
      const p = veinAt(a, t);
      const q = veinAt(b, t);
      d += seg(p, lerpPt(p, q, 0.5 + 0.0)) + seg(lerpPt(p, q, 0.5), q);
    }
  }
  return d;
}

// ---------- polar shapes: palmate, fan and round leaves ----------

export interface PolarShape {
  outline: string;
  pts: Pt[];
  at: (deg: number, r: number) => Pt;
  radius: (deg: number) => number;
}

/** A shape drawn around an origin: r(deg) with 0 pointing up. */
export function polar(origin: Pt, angle: number, r: (deg: number) => number, from: number, to: number, n = 120, scale = 1): PolarShape {
  const at = (deg: number, rr: number): Pt => {
    const a = rad(deg + angle);
    return [origin[0] + Math.sin(a) * rr * scale, origin[1] - Math.cos(a) * rr * scale];
  };
  const pts: Pt[] = [origin];
  for (let i = 0; i <= n; i++) {
    const deg = lerp(from, to, i / n);
    pts.push(at(deg, r(deg)));
  }
  return { outline: `M${P(origin)}${line(pts)}Z`, pts, at, radius: r };
}

/** Peaks along an angle: used for lobes. Each lobe is [centre deg, half-width deg, radius]. */
export function lobes(list: [number, number, number][], floor: number, sharp = 1) {
  return (deg: number) => {
    let best = floor;
    for (const [c, hw, R] of list) {
      const x = Math.abs(deg - c) / hw;
      if (x < 1) best = Math.max(best, floor + (R - floor) * Math.pow(1 - x, sharp));
    }
    return best;
  };
}

/** Rays from the origin to the outline: spokes of a fan, a ginkgo, a lotus pad. */
export function spokes(s: PolarShape, degs: number[], inner = 0.0, reach = 0.92): string {
  let d = '';
  for (const g of degs) {
    const rr = s.radius(g) * reach;
    d += seg(s.at(g, rr * inner), s.at(g, rr));
  }
  return d;
}

// ---------- plant bits ----------

/** A stem curved by `bend` units sideways at the top. Returns sample points for placing leaves. */
export function stemPts(from: Pt, to: Pt, bend: number, n = 12): Pt[] {
  const pts: Pt[] = [];
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const off = bend * Math.sin(Math.PI * t) * (1 - 0.35 * t);
    pts.push([from[0] + dx * t + nx * off, from[1] + dy * t + ny * off]);
  }
  return pts;
}

export const angleBetween = (a: Pt, b: Pt) => (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI;

/** Five (or n) petals around a centre; petal(i) draws one. */
export function ring(n: number, start: number, make: (i: number, angle: number) => void) {
  for (let i = 0; i < n; i++) make(i, start + (360 / n) * i);
}

export function layerSet() {
  const layers: Layer[] = [];
  const add = (k: Kind, d: string) => {
    if (d) layers.push({ k, d });
  };
  return { layers, add };
}

/** A whole blade with the standard layer stack for its tier. */
export function drawBlade(add: (k: Kind, d: string) => void, b: Blade, o: { shade?: 1 | -1 | 0; rib?: boolean; gold?: boolean; foil?: boolean } = {}) {
  add(o.foil ? 'goldfill' : 'fill', b.outline);
  if (o.shade) add('shade', b.half(o.shade));
  add('edge', b.outline);
  if (o.gold) add('gold', b.outline);
  if (o.rib !== false) add('vein', b.midrib());
}
