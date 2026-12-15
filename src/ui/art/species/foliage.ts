/**
 * Chapters 1 to 3: leaves. Row 1 is plain silhouettes (outline, midrib, a few veins);
 * row 2 adds fine veins and compound forms; row 3 adds veinlets, nets and real lobing.
 */
import {
  type Layer, type Pt, angleBetween, blade, circle, closed, ellipse, f, layerSet, lerpPt, lobes, mesh, open, pinnate, polar, quad,
  rng, seg, spokes, stemPts, veinPath, veinlets,
} from './kit';

export type Draw = () => Layer[];

const around = (c: Pt, deg: number, r: number): Pt => [c[0] + Math.sin((deg * Math.PI) / 180) * r, c[1] - Math.cos((deg * Math.PI) / 180) * r];

/** One blade with pinnate veins. `detail` 1 = veins only, 2 = + veinlets, 3 = + net. */
function simpleLeaf(add: (k: never, d: string) => void, o: Parameters<typeof blade>[0], origin: Pt, angle: number, pairs: number, detail: 1 | 2 | 3, v: Parameters<typeof pinnate>[2] = {}, shade: 1 | -1 | 0 = 1) {
  const a = add as unknown as (k: string, d: string) => void;
  const b = blade(o, origin, angle);
  a('fill', b.outline);
  if (shade) a('shade', b.half(shade));
  const veins = pinnate(b, pairs, v);
  a('vein', b.midrib());
  a('vein', veins.map(veinPath).join(''));
  if (detail >= 2) a('fine', veinlets(veins, [0.45, 0.75], 0.3));
  if (detail >= 3) a('fine', mesh(veins, [0.35, 0.6]));
  a('edge', b.outline);
  return { b, veins };
}

// ---------------------------------------------------------------- chapter 1: roots

const bay: Draw = () => {
  const { layers, add } = layerSet();
  add('stem', quad([50, 128], [49, 119], [51, 112]));
  simpleLeaf(add, { len: 98, wid: 36, peak: 0.46, q: 1.15, bend: 6, left: 0.94, seed: 11 }, [51, 113], -3, 8, 1, { from: 0.1, to: 0.78, climb: 0.15 });
  return layers;
};

const mint: Draw = () => {
  const { layers, add } = layerSet();
  add('stem', quad([50, 128], [51, 120], [50, 114]));
  simpleLeaf(add, { len: 84, wid: 56, peak: 0.34, q: 0.85, teeth: 15, depth: 0.1, bend: -4, seed: 4, baseW: 0.2 }, [50, 115], 4, 6, 1, { from: 0.12, to: 0.7, climb: 0.2, reach: 0.78 });
  return layers;
};

const sage: Draw = () => {
  const { layers, add } = layerSet();
  add('stem', quad([49, 128], [50, 120], [50, 111]));
  const { b, veins } = simpleLeaf(add, { len: 90, wid: 40, peak: 0.5, q: 0.62, bend: 5, wobble: 0.09, left: 0.92, seed: 9 }, [50, 112], 2, 8, 1, { from: 0.1, to: 0.8, climb: 0.13, reach: 0.74 });
  add('fine', mesh(veins, [0.3, 0.6]));
  void b;
  return layers;
};

const willow: Draw = () => {
  const { layers, add } = layerSet();
  add('stem', quad([48, 128], [50, 121], [50, 116]));
  simpleLeaf(add, { len: 104, wid: 17, peak: 0.4, q: 1.3, bend: -12, seed: 21 }, [50, 117], -6, 9, 1, { from: 0.08, to: 0.82, climb: 0.1, reach: 0.7 });
  return layers;
};

const lemon: Draw = () => {
  const { layers, add } = layerSet();
  add('stem', quad([50, 128], [49, 122], [50, 117]));
  add('stem', quad([46, 118], [50, 116], [54, 118]));
  simpleLeaf(add, { len: 80, wid: 52, peak: 0.4, q: 0.92, teeth: 22, depth: 0.04, bend: 4, seed: 8, baseW: 0.12 }, [50, 117], 3, 7, 1, { from: 0.14, to: 0.74, climb: 0.18, reach: 0.82 });
  return layers;
};

const clover: Draw = () => {
  const { layers, add } = layerSet();
  const c: Pt = [50, 74];
  add('stem', quad([50, 128], [47, 102], c));
  for (const [ang, len, seed] of [[-74, 32, 2], [72, 31, 5], [-1, 36, 7]] as const) {
    const b = blade({ len, wid: 30, peak: 0.62, q: 0.7, notch: 6, seed, wobble: 0.07 }, around(c, ang, 4), ang);
    add('fill', b.outline);
    add('shade', b.half(ang < 0 ? 1 : -1));
    add('fine', b.midrib(0.1, 0.8));
    // the pale chevron every clover leaflet carries
    const p1 = b.at(-b.wid * 0.3, b.len * 0.4);
    const p2 = b.at(0, b.len * 0.52);
    const p3 = b.at(b.wid * 0.3, b.len * 0.4);
    add('vein', `M${f(p1[0])} ${f(p1[1])}L${f(p2[0])} ${f(p2[1])}L${f(p3[0])} ${f(p3[1])}`);
    add('edge', b.outline);
  }
  return layers;
};

// ---------------------------------------------------------------- chapter 2: rhythm

function frond(add: (k: string, d: string) => void, o: { base: Pt; tip: Pt; bend: number; pairs: number; maxLen: number; gold?: boolean; wid?: number }) {
  const rachis = stemPts(o.base, o.tip, o.bend, 40);
  add('stem', open(rachis));
  const n = o.pairs;
  for (let i = 0; i < n; i++) {
    const t = 0.1 + (0.86 * i) / (n - 1);
    const idx = Math.round(t * 40);
    const p = rachis[idx];
    const dir = angleBetween(rachis[Math.max(0, idx - 2)], rachis[Math.min(40, idx + 2)]);
    const taper = Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.05)) * 0.55 + 0.45 * (1 - t);
    const len = o.maxLen * Math.max(0.2, taper * (t > 0.88 ? 0.7 : 1));
    for (const side of [-1, 1] as const) {
      const jitter = 1 + 0.07 * Math.sin(i * 2.3 + side);
      const b = blade({ len: len * jitter, wid: Math.min(11, 3 + len * 0.2) * (o.wid ?? 1), peak: 0.5, q: 1.1, teeth: len > 14 ? 5 : 0, depth: 0.2, seed: i * 2 + side }, p, dir + side * (62 - t * 22));
      add('fill', b.outline);
      add('shade', b.half(1));
      add('vein', b.midrib(0.05, 0.92));
      add('edge', b.outline);
      if (o.gold) add('gold', b.outline);
    }
  }
  const tipB = blade({ len: o.maxLen * 0.34, wid: 5, q: 1.2, seed: 3 }, rachis[40], angleBetween(rachis[36], rachis[40]));
  add('fill', tipB.outline);
  add('edge', tipB.outline);
}

const fern: Draw = () => {
  const { layers, add } = layerSet();
  frond(add as never, { base: [48, 126], tip: [54, 12], bend: 7, pairs: 13, maxLen: 34 });
  return layers;
};

function fan(add: (k: string, d: string) => void, o: { origin: Pt; angle: number; R: number; spread: number; notch: number; rays: number; gold?: boolean; sharp?: boolean }) {
  const half = o.spread;
  const r = (deg: number) => {
    const edge = 1 - 0.06 * Math.abs(Math.sin(deg * 0.11));
    const dip = o.notch * Math.exp(-Math.pow(deg / 7, 2));
    return o.R * (edge - dip) * (1 - 0.1 * Math.pow(Math.abs(deg) / half, 5));
  };
  const s = polar(o.origin, o.angle, r, -half, half, 90);
  add('fill', s.outline);
  add('shade', polar(o.origin, o.angle, r, 0, half, 50).outline);
  const degs: number[] = [];
  for (let i = 0; i < o.rays; i++) degs.push(-half + 4 + ((2 * half - 8) * i) / (o.rays - 1));
  add('fine', spokes(s, degs, 0.14, 0.96));
  add('edge', s.outline);
  if (o.gold) add('gold', s.outline);
  return s;
}

const ginkgo: Draw = () => {
  const { layers, add } = layerSet();
  add('stem', quad([50, 128], [51, 118], [50, 102]));
  fan(add as never, { origin: [50, 100], angle: 0, R: 58, spread: 60, notch: 0.3, rays: 15 });
  return layers;
};

const olive: Draw = () => {
  const { layers, add } = layerSet();
  const stem = stemPts([48, 128], [56, 14], 5, 30);
  add('stem', open(stem));
  const rand = rng(31);
  for (let i = 0; i < 5; i++) {
    const idx = 7 + i * 4.6;
    const p = stem[Math.round(idx)];
    for (const side of [-1, 1] as const) {
      const b = blade({ len: 36 - i * 1.5, wid: 10.5, peak: 0.45, q: 1.2, bend: side * 2, seed: i * 3 + side }, p, side * (54 - i * 4) + (rand() - 0.5) * 8);
      add('fill', b.outline);
      add('shade', b.half(1));
      add('vein', b.midrib(0.04, 0.9));
      add('fine', veinlets(pinnate(b, 5, { from: 0.2, to: 0.7, climb: 0.12, reach: 0.7 }), [0.5], 0.0));
      add('edge', b.outline);
    }
  }
  const tip = blade({ len: 22, wid: 8, q: 1.2, seed: 2 }, stem[30], 4);
  add('fill', tip.outline);
  add('vein', tip.midrib(0.05, 0.9));
  add('edge', tip.outline);
  // two olives, hanging on short stalks
  for (const [idx, dx] of [[11, 6], [16, -7]] as const) {
    const p = stem[idx];
    const q: Pt = [p[0] + dx * 1.4, p[1] + 9];
    add('stem', quad(p, [p[0] + dx, p[1] + 2], q));
    add('dark', ellipse([q[0] + dx * 0.2, q[1] + 6], 4.2, 6, dx * 1.5));
  }
  return layers;
};

const eucalyptus: Draw = () => {
  const { layers, add } = layerSet();
  const stem = stemPts([47, 128], [54, 16], 6, 24);
  add('stem', open(stem));
  const sizes = [11.5, 11, 10.5, 9.5, 8.5, 7.5];
  sizes.forEach((r, i) => {
    const idx = 4 + i * 3.7;
    const p = stem[Math.round(idx)];
    for (const side of [-1, 1] as const) {
      const c: Pt = [p[0] + side * (r + 3), p[1] - 3 - i * 0.4 + (side > 0 ? 6 : 0)];
      const rx = r * (0.92 + 0.08 * Math.sin(i + side));
      const shape = ellipse(c, rx, r * 0.98, side * 12);
      add('fill', shape);
      add('shade', ellipse([c[0] + side * -1, c[1] + 2], rx * 0.78, r * 0.7, side * 12));
      add('vein', seg(p, [c[0] + side * rx * 0.86, c[1] - 2]));
      add('fine', veinlets([{ a: p, c: lerpPt(p, c, 0.5), b: [c[0] + side * rx * 0.86, c[1] - 2] }], [0.4, 0.62, 0.82], 0.3, 0.9));
      add('edge', shape);
    }
  });
  const top = ellipse([54, 15], 6.5, 8.5, 6);
  add('fill', top);
  add('vein', seg(stem[24], [54, 21]));
  // young, lemony-grey tip pair
  for (const side of [-1, 1] as const) { const e = ellipse([54 + side * 7, 30], 4.4, 6, side * 20); add('fill', e); add('edge', e); }
  add('edge', top);
  return layers;
};

const rosemary: Draw = () => {
  const { layers, add } = layerSet();
  const stem = stemPts([47, 128], [56, 10], 6, 40);
  add('stem', open(stem));
  const rand = rng(77);
  for (let i = 0; i < 30; i++) {
    const idx = 4 + i;
    if (idx > 39) break;
    const p = stem[idx];
    const t = idx / 40;
    for (const side of [-1, 1] as const) {
      const len = (24 - t * 11) * (0.85 + rand() * 0.3);
      const b = blade({ len, wid: 3.6, peak: 0.5, q: 0.9, seed: i * 2 + side }, p, side * (58 - t * 28) + (rand() - 0.5) * 9);
      add('fill', b.outline);
      add('vein', b.midrib(0.05, 0.9));
      add('edge', b.outline);
    }
  }
  return layers;
};

const lavender: Draw = () => {
  const { layers, add } = layerSet();
  add('stem', quad([49, 128], [50, 80], [51, 30]));
  for (const [ang, x, y] of [[-24, 48, 112], [20, 50, 104]] as const) {
    const b = blade({ len: 52, wid: 7, q: 1.2, seed: ang }, [x, y], ang);
    add('fill', b.outline);
    add('vein', b.midrib(0.05, 0.92));
    add('edge', b.outline);
  }
  const rand = rng(5);
  for (let i = 0; i < 9; i++) {
    const y = 76 - i * 6.2;
    const x = 50.4 + Math.sin(i * 0.6) * 0.6;
    const w = 6 - i * 0.28;
    for (const side of [-1, 1] as const) {
      for (let k = 0; k < 2; k++) {
        const c: Pt = [x + side * (w * 0.55 + k * 1.4), y - k * 2.6 + (rand() - 0.5)];
        const e = ellipse(c, 2.4, 3.6, side * 24);
        add('fill', e);
        add('edge', e);
      }
    }
  }
  const budTop = ellipse([50.8, 20], 2.4, 5, 3);
  add('fill', budTop);
  add('edge', budTop);
  return layers;
};

// ---------------------------------------------------------------- chapter 3: strength

const oak: Draw = () => {
  const { layers, add } = layerSet();
  add('stem', quad([50, 128], [49, 120], [50, 114]));
  const lobeMod = (t: number, side: 1 | -1) => {
    const ph = side === 1 ? 0.2 : 0.55;
    const wave = 0.5 + 0.5 * Math.cos((t * 4.3 + ph) * Math.PI * 2);
    return 0.5 + 0.7 * Math.pow(wave, 0.85) * (0.9 + 0.1 * side);
  };
  const b = blade({ len: 100, wid: 56, peak: 0.55, q: 0.9, mod: lobeMod, bend: 3, seed: 14 }, [50, 115], 2);
  add('fill', b.outline);
  add('shade', b.half(1));
  const veins = pinnate(b, 7, { from: 0.1, to: 0.78, climb: 0.16, reach: 0.9 });
  add('vein', b.midrib());
  add('vein', veins.map(veinPath).join(''));
  add('fine', veinlets(veins, [0.45, 0.72], 0.26));
  add('edge', b.outline);
  return layers;
};

function palmate(add: (k: string, d: string) => void, o: { origin: Pt; R: number; angle?: number; list: [number, number, number][]; floor: number; sharp: number; teeth?: boolean; gold?: boolean; veinDegs: number[]; stem?: boolean }) {
  const base = lobes(o.list, o.floor, o.sharp);
  const r = (deg: number) => {
    const rr = base(deg);
    return o.teeth ? rr * (1 + 0.035 * Math.sin(deg * 1.9) + 0.025 * Math.sin(deg * 4.3)) : rr;
  };
  const lo = Math.min(...o.list.map((l) => l[0] - l[1]));
  const hi = Math.max(...o.list.map((l) => l[0] + l[1]));
  const s = polar(o.origin, o.angle ?? 0, r, lo - 4, hi + 4, 220);
  add('fill', s.outline);
  add('shade', polar(o.origin, o.angle ?? 0, r, 0, hi + 4, 120).outline);
  add('vein', spokes(s, o.veinDegs, 0, 0.94));
  const fines: string[] = [];
  for (const d of o.veinDegs) {
    const rr = s.radius(d) * 0.94;
    for (const t of [0.38, 0.62]) {
      for (const side of [-1, 1]) {
        const p = s.at(d, rr * t);
        const q = s.at(d + side * 12, Math.min(rr * (t + 0.22), s.radius(d + side * 12) * 0.86));
        fines.push(seg(p, q));
      }
    }
  }
  add('fine', fines.join(''));
  add('edge', s.outline);
  if (o.gold) add('gold', s.outline);
  return s;
}

export function mapleLeaf(add: (k: string, d: string) => void, origin: Pt, R: number, gold = false, angle = 0) {
  add('stem', quad([50, 128], [49, 120], origin));
  return palmate(add, {
    origin, R, angle, gold, teeth: true, floor: R * 0.2, sharp: 0.9,
    list: [[0, 25, R], [-54, 21, R * 0.86], [54, 20, R * 0.8], [-100, 15, R * 0.5], [101, 15, R * 0.46]],
    veinDegs: [0, -54, 54, -100, 101],
  });
}
const maple: Draw = () => {
  const { layers, add } = layerSet();
  mapleLeaf(add as never, [50, 90], 66);
  return layers;
};

const monstera: Draw = () => {
  const { layers, add } = layerSet();
  const c: Pt = [50, 62];
  add('stem', quad([50, 128], [52, 108], [50, 90]));
  const slits = [-142, -104, -68, -34, 34, 68, 104, 142];
  const r = (deg: number) => {
    let rr = 50 * (1 - 0.3 * Math.exp(-Math.pow((Math.abs(deg) - 180) / 15, 2))) * (1 + 0.16 * Math.exp(-Math.pow(deg / 34, 2)) - 0.06 * Math.pow(Math.abs(deg) / 90 - 1, 2));
    for (const s of slits) {
      const x = Math.abs(deg - s);
      if (x < 4) rr *= 0.3 + 0.7 * Math.pow(x / 4, 1.3);
    }
    return rr;
  };
  const pts: Pt[] = [];
  for (let i = 0; i < 180; i++) {
    const deg = -180 + (360 * i) / 180;
    const rr = r(deg) * (deg > -90 && deg < 90 ? 1.06 : 1);
    const a = (deg * Math.PI) / 180;
    pts.push([c[0] + Math.sin(a) * rr * 0.95, c[1] - Math.cos(a) * rr * 1.02]);
  }
  const outline = `M${pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}Z`;
  const holes = [[41, 52, 2.6, 4.6, 20], [59, 54, 2.6, 4.4, -20], [43, 68, 2.4, 4, 10], [57, 70, 2.4, 3.8, -10]] as const;
  add('fill', outline + holes.map(([x, y, rx, ry, a]) => ellipse([x, y], rx, ry, a)).join(''));
  add('vein', open([[50, 92], [50, 66], [50, 14]]));
  const rays: string[] = [];
  for (let i = 0; i < slits.length; i++) {
    const a = slits[i] + (slits[i] > 0 ? -16 : 16);
    for (const mult of [0.5, 0.8]) {
      rays.push(seg([50, 60], [c[0] + Math.sin((a * Math.PI) / 180) * 46 * mult * 1.2, c[1] - Math.cos((a * Math.PI) / 180) * 48 * mult * 1.0]));
    }
  }
  add('fine', rays.join(''));
  add('edge', outline);
  return layers;
};

const fig: Draw = () => {
  const { layers, add } = layerSet();
  add('stem', quad([50, 128], [51, 110], [50, 96]));
  palmate(add as never, {
    origin: [50, 96], R: 76, floor: 36, sharp: 0.55,
    list: [[0, 30, 82], [-58, 24, 60], [60, 23, 56], [-104, 18, 40], [106, 18, 38]],
    veinDegs: [0, -58, 60, -104, 106, -30, 31],
  });
  return layers;
};

const ivy: Draw = () => {
  const { layers, add } = layerSet();
  add('stem', quad([48, 128], [53, 112], [50, 92]));
  const s = palmate(add as never, {
    origin: [50, 94], R: 70, floor: 34, sharp: 1.5,
    list: [[0, 26, 84], [-56, 22, 60], [57, 23, 58], [-108, 20, 40], [110, 20, 38], [-150, 16, 30], [152, 16, 28]],
    veinDegs: [0, -56, 57, -108, 110],
  });
  void s;
  return layers;
};

const birch: Draw = () => {
  const { layers, add } = layerSet();
  add('stem', quad([50, 128], [49, 120], [50, 114]));
  const b = blade({ len: 98, wid: 64, peak: 0.28, q: 0.8, teeth: 20, depth: 0.12, baseW: 0.55, bend: 3, seed: 17 }, [50, 114], 2);
  add('fill', b.outline);
  add('shade', b.half(1));
  const veins = pinnate(b, 9, { from: 0.08, to: 0.8, climb: 0.14, reach: 0.9 });
  add('vein', b.midrib());
  add('vein', veins.map(veinPath).join(''));
  add('fine', veinlets(veins, [0.45, 0.75], 0.28));
  add('fine', mesh(veins, [0.5]));
  add('edge', b.outline);
  return layers;
};

export const foliage: Record<string, Draw> = {
  bay, mint, sage, willow, lemon, clover,
  fern, ginkgo, olive, eucalyptus, rosemary, lavender,
  oak, maple, monstera, fig, ivy, birch,
};

export { fan, frond, palmate, closed, circle, ellipse };
