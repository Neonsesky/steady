/**
 * Botanical leaf geometry. One function turns a seed into a hand-pressed leaf:
 * base at (0,0), tip near (0,-H), length about 52 units. Shared by Leaf and SprigRing.
 */

/** Small deterministic PRNG so day N always draws the same leaf. */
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

export interface LeafShape {
  outline: string;
  midrib: string;
  veins: string;
  petiole: string;
  /** Slight tilt of the whole leaf, degrees. */
  tilt: number;
  length: number;
}

export interface LeafOptions {
  /** Narrower, drooping variant for gentle days. */
  soft?: boolean;
  /** Vein pairs; default 4 or 5 by seed. */
  veinPairs?: number;
}

const f = (n: number) => Math.round(n * 100) / 100;

export function leafShape(seed: number, opts: LeafOptions = {}): LeafShape {
  const r = rng(seed);
  const soft = !!opts.soft;
  const H = 48 + r() * 5;
  const wScale = soft ? 0.74 : 1;
  const wR = (13 + r() * 4.2) * wScale;
  const wL = (13 + r() * 4.2) * wScale;
  const tx = (r() - 0.5) * 5;
  const lean = ((r() - 0.5) * 8 + (soft ? 6 : 0));
  const shoulder = 0.4 + r() * 0.1; // where the leaf is widest, as a fraction of its length
  const tilt = (r() - 0.5) * 8 + (soft ? 9 : 0);
  const pairs = opts.veinPairs ?? (r() > 0.5 ? 5 : 4);

  // Everything bends together: x += lean * (|y| / H)^2
  const bx = (x: number, y: number) => x + lean * (y / H) * (y / H);
  const P = (x: number, y: number) => `${f(bx(x, y))} ${f(y)}`;

  const yS = -H * shoulder;
  const right =
    `C${P(wR * 0.95, -H * 0.02)} ${P(wR * 1.08, yS * 0.55)} ${P(wR, yS)}` +
    `C${P(wR * 0.92, -H * 0.7)} ${P(tx + wR * 0.28, -H * 0.9)} ${P(tx, -H)}`;
  const left =
    `C${P(tx - wL * 0.28, -H * 0.9)} ${P(-wL * 0.92, -H * 0.7)} ${P(-wL, yS)}` +
    `C${P(-wL * 1.08, yS * 0.55)} ${P(-wL * 0.95, -H * 0.02)} ${P(0, 0)}`;
  const outline = `M${P(0, 0)}${right}${left}Z`;

  // Midrib is a quadratic: x(t) = lean * (0.94 t)^2 under the same bend.
  const top = H * 0.94;
  const midrib = `M0 0Q${f(0)} ${f(-top / 2)} ${f(bx(tx * 0.9, -top))} ${f(-top)}`;
  const mid = (t: number) => {
    const y = -top * t;
    const x = bx(tx * 0.9 * t * t, y);
    // tangent
    const y2 = -top * (t + 0.01);
    const x2 = bx(tx * 0.9 * (t + 0.01) * (t + 0.01), y2);
    const dx = x2 - x;
    const dy = y2 - y;
    const len = Math.hypot(dx, dy) || 1;
    return { x, y, nx: -dy / len, ny: dx / len }; // normal points to +x side when going up
  };
  const halfW = (t: number, w: number) => w * Math.sin(Math.PI * Math.pow(Math.min(0.999, (top * t) / H), 0.82)) * 1.02;

  let veins = '';
  for (let i = 0; i < pairs; i++) {
    const t0 = 0.2 + (i * 0.56) / Math.max(1, pairs - 1) + (r() - 0.5) * 0.025;
    const a = mid(t0);
    const t1 = Math.min(0.97, t0 + 0.16);
    for (const side of [1, -1] as const) {
      const w = side === 1 ? wR : wL;
      const e = mid(t1);
      const reach = halfW(t1, w) * (0.74 + r() * 0.08);
      const ex = e.x + e.nx * side * reach;
      const ey = e.y + e.ny * side * reach;
      const cx = a.x + (ex - a.x) * 0.35 + (side === 1 ? 1 : -1) * 0.6;
      const cy = a.y + (ey - a.y) * 0.8;
      veins += `M${f(a.x)} ${f(a.y)}Q${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)}`;
    }
  }
  const petiole = `M0 0Q${f(r() > 0.5 ? 1.6 : -1.6)} 4 ${f((r() - 0.5) * 3)} 7.5`;
  return { outline, midrib, veins, petiole, tilt, length: H };
}
