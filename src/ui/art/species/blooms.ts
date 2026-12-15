/**
 * Chapters 4 and 5: pressed flowers, then gilded ones. Colour appears here for the first time
 * (muted blush, dusty blue, paper cream) and chapter 5 carries a thin gold-foil edge.
 */
import { fan, frond, mapleLeaf } from './foliage';
import type { Draw } from './foliage';
import {
  type Layer, type Pt, angleBetween, blade, circle, ellipse, f, layerSet, lerpPt, mesh, open, pinnate, polar, quad, rng, seg, spokes,
  stemPts, veinPath, veinlets,
} from './kit';

type Add = (k: string, d: string) => void;

const rad = (d: number) => (d * Math.PI) / 180;
const around = (c: Pt, deg: number, r: number): Pt => [c[0] + Math.sin(rad(deg)) * r, c[1] - Math.cos(rad(deg)) * r];

function petalRing(add: Add, c: Pt, o: { n: number; len: number; wid: number; start?: number; kind: string; shade?: string; notch?: number; peak?: number; q?: number; fine?: boolean; gold?: boolean; seed?: number; teeth?: number }) {
  const rand = rng(o.seed ?? 3);
  for (let i = 0; i < o.n; i++) {
    const ang = (o.start ?? 0) + (360 / o.n) * i + (rand() - 0.5) * 7;
    const len = o.len * (0.93 + rand() * 0.14);
    const b = blade({ len, wid: o.wid * (0.94 + rand() * 0.12), peak: o.peak ?? 0.62, q: o.q ?? 0.75, notch: o.notch, teeth: o.teeth, depth: 0.2, seed: i + (o.seed ?? 3), wobble: 0.06 }, c, ang);
    add(o.kind, b.outline);
    if (o.shade) add(o.shade, b.half(i % 2 ? 1 : -1));
    if (o.fine !== false) {
      add('fine', b.midrib(0.1, 0.82));
      for (const s of [-0.3, 0.3]) add('fine', open([b.at(0, len * 0.08), b.at(s * o.wid * 0.5, len * 0.5), b.at(s * o.wid * 0.7, len * 0.85)]));
    }
    add('edge', b.outline);
    if (o.gold) add('gold', b.outline);
  }
}

function stamens(add: Add, c: Pt, n: number, r: number, seed = 2) {
  const rand = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = (360 / n) * i + rand() * 20;
    const rr = r * (0.7 + rand() * 0.4);
    const p = around(c, a, rr);
    add('fine', seg(c, p));
    add('dot', circle(p, 1.1));
  }
}

function sprigLeaf(add: Add, origin: Pt, angle: number, len: number, wid: number, seed: number, teeth = 9) {
  const b = blade({ len, wid, peak: 0.45, q: 1.1, teeth, depth: 0.12, seed }, origin, angle);
  add('fill', b.outline);
  add('shade', b.half(1));
  add('vein', b.midrib());
  add('fine', pinnate(b, 4, { from: 0.18, to: 0.7, climb: 0.14, reach: 0.82 }).map(veinPath).join(''));
  add('edge', b.outline);
  return b;
}

// ---------------------------------------------------------------- chapter 4: bloom

const cherry: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  const twig = stemPts([30, 128], [76, 26], -10, 30);
  a('stem', open(twig));
  a('stem', quad(twig[14], [58, 80], [88, 70]));
  sprigLeaf(a, twig[9], -38, 30, 15, 4);
  sprigLeaf(a, twig[20], 62, 26, 13, 7);
  const spots: [Pt, number, number][] = [[[38, 52], 21, 12], [[70, 94], 17, 40], [[62, 34], 15, 70], [[22, 90], 11, 20]];
  for (const [c, r, rot] of spots) {
    a('stem', quad(twig[Math.min(29, Math.max(6, Math.round((128 - c[1]) / 3.6)))], lerpPt(twig[12], c, 0.6), c));
    petalRing(a, c, { n: 5, len: r, wid: r * 0.92, start: rot, kind: 'cream', notch: r * 0.13, q: 0.7, peak: 0.7, seed: Math.round(r) });
    petalRing(a, c, { n: 5, len: r * 0.42, wid: r * 0.4, start: rot, kind: 'rose', fine: false, q: 0.8, peak: 0.5, seed: 4 });
    a('core', circle(c, r * 0.1));
    stamens(a, c, 9, r * 0.36, Math.round(r));
  }
  return layers;
};

const pansy: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  a('stem', quad([50, 128], [46, 108], [50, 82]));
  sprigLeaf(a, [48, 118], -62, 30, 15, 3, 7);
  sprigLeaf(a, [52, 112], 58, 28, 14, 5, 7);
  const c: Pt = [50, 62];
  // two upper petals, two side petals, one broad lower petal
  const spec: [number, number, number, string][] = [[-26, 40, 36, 'blue'], [24, 40, 36, 'blue'], [-76, 36, 34, 'rose'], [78, 36, 34, 'rose'], [180, 44, 50, 'cream']];
  for (const [ang, len, wid, kind] of spec) {
    const b = blade({ len, wid, peak: 0.62, q: 0.6, seed: ang, wobble: 0.08 }, c, ang);
    a(kind, b.outline);
    a('shade', b.half(ang < 0 ? 1 : -1));
    for (let i = -2; i <= 2; i++) a('fine', seg(b.at(0, 3), b.at(i * wid * 0.17, len * 0.62)));
    a('edge', b.outline);
  }
  // face whiskers and blotch
  for (let i = -3; i <= 3; i++) a('dark', ellipse(around(c, 180 + i * 17, 11), 0.9, 6.5, 180 + i * 17));
  a('dark', ellipse(around(c, 0, 12), 5, 9, 0));
  a('core', circle(c, 4.2));
  a('dot', circle([c[0] - 1, c[1] - 1], 1.2));
  return layers;
};

const cornflower: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  const stem = stemPts([48, 128], [50, 72], 4, 12);
  a('stem', open(stem));
  for (const [ang, x, y, len] of [[-34, 49, 120, 46], [30, 50, 106, 40]] as const) {
    const b = blade({ len, wid: 8, q: 1.3, seed: ang }, [x, y], ang);
    a('fill', b.outline); a('vein', b.midrib(0.05, 0.9)); a('edge', b.outline);
  }
  const c: Pt = [50, 52];
  // outer florets: trumpets with a ragged, toothed lip
  petalRing(a, c, { n: 11, len: 34, wid: 12, kind: 'blue', shade: 'shade', q: 0.9, peak: 0.7, teeth: 5, seed: 8 });
  petalRing(a, c, { n: 8, len: 23, wid: 9, start: 20, kind: 'blue', q: 0.9, peak: 0.7, teeth: 4, fine: false, seed: 12 });
  // heart: small tufted florets
  a('dark', circle(c, 6.5));
  const rand = rng(3);
  for (let i = 0; i < 9; i++) a('dot', circle(around(c, i * 40 + rand() * 20, 2.5 + rand() * 3.4), 0.9));
  // bracts, like shingles under the head
  for (let i = 0; i < 7; i++) {
    const p = around([50, 76], -60 + i * 20, 11);
    const e = ellipse(p, 4.2, 6.2, -60 + i * 20);
    a('fill', e); a('edge', e);
  }
  return layers;
};

const jasmine: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  const stem = stemPts([34, 128], [66, 18], -9, 32);
  a('stem', open(stem));
  for (let i = 0; i < 4; i++) {
    const idx = 5 + i * 5;
    const p = stem[idx];
    for (const side of [-1, 1] as const) sprigLeaf(a, p, side * (62 - i * 5), 21 - i * 2, 9 - i * 0.6, i * 2 + side + 6, 0);
  }
  const tipLeaf = sprigLeaf(a, stem[30], 10, 20, 8, 15, 0);
  void tipLeaf;
  const flowers: [Pt, number][] = [[[28, 52], 20], [[78, 58], 17], [[56, 24], 12]];
  for (const [c, r] of flowers) {
    a('stem', quad(stem[Math.round((128 - c[1]) / 3.5)] ?? stem[12], lerpPt(stem[16], c, 0.6), c));
    petalRing(a, c, { n: 5, len: r, wid: r * 0.5, start: c[0] * 3, kind: 'cream', shade: 'shade', q: 0.85, peak: 0.56, seed: Math.round(r + c[0]) });
    a('core', circle(c, r * 0.1));
  }
  // buds
  for (const [c, ang] of [[[44, 78], -30], [[68, 84], 28]] as [Pt, number][]) {
    a('stem', quad([c[0] + (ang < 0 ? 4 : -4), c[1] + 14], [c[0], c[1] + 8], c));
    const b = blade({ len: 14, wid: 6, peak: 0.55, q: 1.1, seed: 2 }, c, ang);
    a('cream', b.outline); a('shade', b.half(1)); a('edge', b.outline);
    a('rose', ellipse(b.at(0, 4), 1.6, 2.6, ang));
  }
  return layers;
};

const chamomile: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  const stem = stemPts([48, 128], [50, 64], 5, 20);
  a('stem', open(stem));
  // feathery foliage: thread-thin pinnae
  for (const side of [-1, 1] as const) {
    const base = stem[side < 0 ? 4 : 8];
    const spine = stemPts(base, [base[0] + side * 36, base[1] - 34], side * 4, 10);
    a('stem', open(spine));
    spine.slice(2).forEach((p, i) => {
      for (const s of [-1, 1] as const) {
        const b = blade({ len: 12 - i * 0.7, wid: 2.4, q: 1.4, seed: i }, p, angleBetween(spine[i + 1], spine[i + 2] ?? spine[i + 1]) + s * 58);
        a('fill', b.outline); a('edge', b.outline);
      }
    });
  }
  const c: Pt = [50, 48];
  petalRing(a, c, { n: 15, len: 30, wid: 10.5, kind: 'cream', shade: 'shade', q: 0.95, peak: 0.55, notch: 2, seed: 6 });
  a('core', circle(c, 10.5));
  const rand = rng(11);
  for (let i = 0; i < 20; i++) a('dark', circle(around(c, rand() * 360, rand() * 8.5), 0.6));
  a('dot', ellipse([c[0] - 3, c[1] - 3], 3, 2, -30));
  return layers;
};

const rose: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  a('stem', quad([66, 128], [74, 112], [60, 96]));
  sprigLeaf(a, [70, 114], 48, 30, 16, 3, 12);
  sprigLeaf(a, [70, 120], 8, 28, 14, 9, 11);
  const c: Pt = [48, 58];
  // opened bloom seen from above: rings of broad petals, each ring smaller and rolled tighter
  petalRing(a, c, { n: 6, len: 40, wid: 38, start: 10, kind: 'rose', shade: 'rose2', peak: 0.7, q: 0.5, notch: 3, seed: 3 });
  petalRing(a, c, { n: 5, len: 29, wid: 28, start: 40, kind: 'rose', shade: 'rose2', peak: 0.7, q: 0.5, seed: 6 });
  petalRing(a, c, { n: 4, len: 19, wid: 19, start: 15, kind: 'rose', shade: 'rose2', peak: 0.7, q: 0.55, fine: false, seed: 8 });
  const heart = open(Array.from({ length: 22 }, (_, i) => around(c, i * 52, 1.2 + i * 0.36)));
  a('vein', heart);
  a('rose2', ellipse(c, 3.6, 3.2, 20));
  return layers;
};

// ---------------------------------------------------------------- chapter 5: steady (foil edge)

const recolour = (layers: Layer[], map: Partial<Record<string, string>>): Layer[] => layers.map((l) => ({ k: (map[l.k] ?? l.k) as Layer['k'], d: l.d }));

const goldmaple: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  const s = mapleLeaf(a, [50, 90], 68, true);
  const out = recolour(layers, { fill: 'goldfill', vein: 'gvein', fine: 'gvein' });
  void s;
  return [...out.filter((l) => l.k !== 'shade'), ...out.filter((l) => l.k === 'shade').map((l) => ({ k: 'shade' as const, d: l.d }))].sort((x, y) => order(x.k) - order(y.k));
};
function order(k: string): number {
  return ['stem', 'goldfill', 'fill', 'silver', 'shade', 'cream', 'rose', 'rose2', 'blue', 'edge', 'vein', 'fine', 'gvein', 'gold', 'dark', 'core', 'dot'].indexOf(k);
}

const silverfern: Draw = () => {
  const { layers, add } = layerSet();
  frond(add as Add, { base: [46, 126], tip: [56, 10], bend: -8, pairs: 14, maxLen: 36, gold: true });
  const out = recolour(layers, { fill: 'silver' });
  const spots: Layer[] = [];
  const rand = rng(41);
  for (let i = 0; i < 16; i++) spots.push({ k: 'dot', d: circle([44 + rand() * 20 - (i % 2) * 6, 22 + i * 6.2], 0.9) });
  return [...out, ...spots];
};

const desertrose: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  a('stem', quad([50, 128], [47, 118], [52, 104]));
  // a rosette of thick leaves at the base
  for (const [ang, len] of [[-70, 30], [-34, 36], [34, 34], [72, 28]] as const) {
    const b = blade({ len, wid: 14, peak: 0.6, q: 0.8, seed: ang }, [50, 112], ang);
    a('fill', b.outline); a('shade', b.half(1)); a('vein', b.midrib()); a('edge', b.outline); a('gold', b.outline);
  }
  const c: Pt = [50, 62];
  petalRing(a, c, { n: 5, len: 44, wid: 42, start: 14, kind: 'rose', shade: 'rose2', peak: 0.7, q: 0.6, notch: 3, gold: true, seed: 14 });
  // paler throat
  petalRing(a, c, { n: 5, len: 18, wid: 15, start: 14, kind: 'cream', peak: 0.55, fine: false, seed: 3 });
  a('core', circle(c, 3.6));
  a('dot', circle(c, 1.4));
  return layers;
};

const lotus: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  const base: Pt = [50, 104];
  // water-lily pad beneath
  const pad = ellipse([50, 116], 40, 10, 0);
  a('fill', pad); a('shade', pad); a('edge', pad); a('gold', pad);
  a('fine', spokes(polar([50, 116], 0, () => 36, -90, 90, 30), [-70, -40, -12, 14, 42, 70], 0, 0.9));
  const draw = (ang: number, len: number, wid: number, kind: string, shade: boolean) => {
    const b = blade({ len, wid, peak: 0.55, q: 0.95, seed: Math.round(ang + len) }, base, ang);
    a(kind, b.outline);
    if (shade) a('rose2', b.half(ang < 0 ? 1 : -1));
    for (const k of [-0.6, -0.3, 0, 0.3, 0.6]) a('fine', open([b.at(0, 3), b.at(k * wid * 0.45, len * 0.5), b.at(k * wid * 0.55, len * 0.9)]));
    a('edge', b.outline);
    a('gold', b.outline);
  };
  for (const ang of [-72, 72]) draw(ang, 56, 24, 'cream', false);
  for (const ang of [-46, 46]) draw(ang, 70, 28, 'cream', true);
  for (const ang of [-22, 22]) draw(ang, 82, 30, 'rose', true);
  draw(0, 92, 32, 'cream', true);
  a('core', ellipse([50, 100], 5, 2.5, 0));
  return layers;
};

const edelweiss: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  const stem = stemPts([50, 128], [50, 76], 3, 10);
  a('stem', open(stem));
  for (const [ang, y, len] of [[-58, 112, 36], [54, 104, 32], [-48, 92, 24]] as const) {
    const b = blade({ len, wid: 9, q: 1.2, seed: ang }, [50, y], ang);
    a('fill', b.outline); a('vein', b.midrib(0.05, 0.9)); a('edge', b.outline); a('gold', b.outline);
  }
  const c: Pt = [50, 52];
  petalRing(a, c, { n: 9, len: 38, wid: 12, start: 8, kind: 'cream', shade: 'shade', q: 1.0, peak: 0.45, gold: true, seed: 2 });
  petalRing(a, c, { n: 7, len: 26, wid: 10, start: 26, kind: 'cream', q: 1.0, peak: 0.45, gold: true, fine: false, seed: 6 });
  for (const [dx, dy] of [[-5, -3], [4, -5], [0, 4], [-1, -9], [7, 3]]) {
    const p: Pt = [c[0] + dx, c[1] + dy];
    a('core', circle(p, 3.2));
    a('dot', circle([p[0] - 0.6, p[1] - 0.6], 0.9));
  }
  return layers;
};

const goldginkgo: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  a('stem', quad([50, 128], [51, 118], [50, 102]));
  fan(a, { origin: [50, 100], angle: 0, R: 60, spread: 60, notch: 0.3, rays: 17, gold: true });
  const out = recolour(layers, { fill: 'goldfill', fine: 'gvein' });
  const dots: Layer[] = [];
  const rand = rng(9);
  for (let i = 0; i < 12; i++) dots.push({ k: 'dot', d: circle([50 + (rand() - 0.5) * 70, 40 + rand() * 40], 0.8) });
  return [...out, ...dots].sort((x, y) => order(x.k) - order(y.k));
};

export const blooms: Record<string, Draw> = { cherry, pansy, cornflower, jasmine, chamomile, rose, goldmaple, silverfern, desertrose, lotus, edelweiss, goldginkgo };
export { sprigLeaf, petalRing, around, order, recolour, f, mesh, veinlets, lerpPt };
