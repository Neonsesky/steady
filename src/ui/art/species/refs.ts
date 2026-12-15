/**
 * Just ours: nine very rare leaves that carry the couple's references. Each is a real leaf drawn
 * botanically; the reference lives in the details (vein pattern, colour, shape), never in a logo.
 * Layers are returned in drawing order.
 */
import type { Draw } from './foliage';
import { type Layer, type Pt, blade, circle, ellipse, f, layerSet, lerpPt, open, pinnate, polar, poly, quad, rng, seg, veinPath, veinlets } from './kit';

type Add = (k: string, d: string) => void;
const rad = (d: number) => (d * Math.PI) / 180;
const around = (c: Pt, deg: number, r: number): Pt => [c[0] + Math.sin(rad(deg)) * r, c[1] - Math.cos(rad(deg)) * r];
const out = (l: Layer[]) => l;
const P = (p: Pt) => `${f(p[0])} ${f(p[1])}`;

/** Parallel arcs along a blade: the veins of a lily, an anubias, a plantain. */
function parallel(b: ReturnType<typeof blade>, n: number, spread: number, from = 0.04, to = 0.94): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const v = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
    const w = v * b.wid * spread * 0.5;
    d += open([b.at(w * 0.15, b.len * from), b.at(w, b.len * 0.5), b.at(w * 0.12, b.len * to)]);
  }
  return d;
}

// ---------------------------------------------------------------- 1. gold leaf

const goldleaf: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  a('stem', quad([50, 129], [49, 122], [50, 114]));
  // three sheets of foil laid over each other, slightly turned, the way gilders lap leaf
  for (const [ang, len, wid, seed] of [[-5, 96, 62, 3], [4, 90, 56, 5], [-1, 82, 46, 9]] as const) {
    const b = blade({ len, wid, peak: 0.42, q: 1.05, wobble: 0.1, seed }, [50, 117], ang);
    a('goldfill', b.outline);
    if (len === 90) a('goldhammer', b.half(-1));
    a('gold', b.outline);
    if (len === 82) {
      const veins = pinnate(b, 6, { from: 0.12, to: 0.78, climb: 0.16, reach: 0.78 });
      a('gvein', b.midrib());
      a('gvein', veins.map(veinPath).join(''));
      a('gvein', veinlets(veins, [0.55], 0.26));
    }
  }
  // beaten metal: little hammer dimples and a few bright specks
  const rand = rng(72);
  let dimples = '';
  for (let i = 0; i < 34; i++) {
    const y = 34 + rand() * 76;
    const half = Math.max(6, 24 * Math.sin(((y - 28) / 90) * Math.PI));
    const x = 50 + (rand() * 2 - 1) * half * 0.85;
    dimples += circle([x, y], 0.9 + rand() * 1.5);
  }
  a('goldhammer', dimples);
  for (let i = 0; i < 12; i++) a('dot', circle([40 + rand() * 22, 36 + rand() * 66], 0.7));
  return out(layers);
};

// ---------------------------------------------------------------- 2. lily leaf

const lily: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  a('stem', quad([40, 129], [39, 124], [41, 117]));
  const b = blade({ len: 92, wid: 34, peak: 0.4, q: 1.45, bend: 7, seed: 18 }, [41, 119], -9);
  a('fill', b.outline);
  a('shade', b.half(1));
  a('vein', b.midrib());
  a('fine', parallel(b, 6, 0.9));
  a('edge', b.outline);
  // one bloom on its own thread of stem, pressed flat: six tepals, cream with a blush stripe
  const c: Pt = [68, 42];
  a('stem', quad([42, 118], [58, 104], c));
  const rand = rng(4);
  for (let i = 0; i < 6; i++) {
    const ang = 14 + i * 60;
    const len = 26 * (0.95 + rand() * 0.1);
    const t = blade({ len, wid: 15, peak: 0.55, q: 1.1, wobble: 0.05, seed: i + 3 }, c, ang);
    a('cream', t.outline);
    a('shade', t.half(i % 2 ? 1 : -1));
    a('rose', poly([t.at(0, len * 0.12), t.at(-1.5, len * 0.45), t.at(0, len * 0.86), t.at(1.5, len * 0.45)]));
    a('edge', t.outline);
    a('fine', t.midrib(0.08, 0.86));
  }
  for (let i = 0; i < 6; i++) {
    const p = around(c, 14 + i * 60 + 8, 12);
    a('fine', seg(c, p));
    a('rose2', ellipse(p, 1.5, 2.6, 14 + i * 60));
  }
  a('core', circle(c, 2.2));
  return out(layers);
};

// ---------------------------------------------------------------- 3. black and gold jewel leaf

const jewel: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  a('stem', quad([50, 129], [51, 124], [50, 119]));
  const b = blade({ len: 88, wid: 58, peak: 0.42, q: 1.1, bend: 2, wobble: 0.04, seed: 11 }, [50, 117], 0);
  a('ink', b.outline);
  a('inkshade', b.half(1));
  // jewel orchid: five fine golden veins running the length of the leaf, plus cross threads
  for (let i = 0; i < 5; i++) {
    const v = (i - 2) / 2;
    const w = v * b.wid * 0.72 * 0.5;
    a('gold', open([b.at(w * 0.1, b.len * 0.04), b.at(w * 1.05, b.len * 0.45), b.at(w * 0.12, b.len * 0.94)]));
  }
  let cross = '';
  for (let k = 0; k < 7; k++) {
    const t = 0.16 + k * 0.1;
    cross += open([b.at(-b.wid * 0.3 * Math.sin(Math.PI * t), b.len * t), b.at(0, b.len * (t + 0.018)), b.at(b.wid * 0.3 * Math.sin(Math.PI * t), b.len * t)]);
  }
  a('gvein', cross);
  a('gold', b.outline);
  // a tiny faceted gem set at the stem: table, crown facets, girdle
  const g: Pt = [50, 113];
  const rim = [0, 1, 2, 3, 4, 5].map((i) => around(g, i * 60, 7.2));
  const tab = [0, 1, 2, 3, 4, 5].map((i) => around(g, i * 60 + 30, 3.6));
  a('goldfill', poly(rim));
  rim.forEach((p, i) => {
    const n = rim[(i + 1) % 6];
    const t1 = tab[i];
    const t0 = tab[(i + 5) % 6];
    a(i % 2 ? 'cream' : 'goldfill', poly([p, t0, t1]));
    a('gold', poly([p, n, t1], false));
  });
  a('cream', poly(tab));
  a('gold', poly(rim));
  a('gold', poly(tab));
  return out(layers);
};

// ---------------------------------------------------------------- 4. the Mercedes leaf

const mercedes: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  a('stem', quad([50, 129], [49, 122], [50, 115]));
  const b = blade({ len: 100, wid: 68, peak: 0.45, q: 1.0, wobble: 0.04, seed: 23 }, [50, 117], 0);
  a('silver', b.outline);
  a('shade', b.half(-1));
  const c = b.at(0, 52);
  // quiet radial veins, then a thin ring, then three heavy veins meeting at the centre
  let rays = '';
  for (let i = 0; i < 14; i++) {
    const ang = i * (360 / 14) + 12;
    rays += seg(around(c, ang, 20), around(c, ang, 34 - Math.abs(Math.sin(rad(ang))) * 2));
  }
  a('shinefine', rays);
  a('shinefine', open([b.at(0, 4), b.at(0, 20), b.at(0, 30)]));
  a('edge', b.outline);
  const R = 17;
  a('ring', circle(c, R));
  for (const ang of [0, 120, 240]) {
    const tip = around(c, ang, R - 0.5);
    const l = around(c, ang - 90, 2.1);
    const r = around(c, ang + 90, 2.1);
    a('shine', poly([tip, l, r]));
  }
  a('shine', circle(c, 1.6));
  return out(layers);
};

// ---------------------------------------------------------------- 5. the BMW leaf

const bmw: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  a('stem', quad([50, 129], [51, 118], [50, 106]));
  const C: Pt = [50, 68];
  const rr = (deg: number) => 40 + Math.sin(rad(deg * 3 + 20)) * 0.9;
  const sector = (from: number, to: number) => {
    const s = polar(C, 0, rr, from, to, 24);
    return `M${P(C)}${s.pts.slice(1).map((p) => `L${P(p)}`).join('')}Z`;
  };
  // blue in the upper left and lower right, silver-white in the other two
  a('blue', sector(270, 360));
  a('blue', sector(90, 180));
  a('white', sector(0, 90));
  a('white', sector(180, 270));
  const whole = polar(C, 0, rr, 0, 360, 96);
  let veins = '';
  for (const ang of [22, 67, 112, 157, 202, 247, 292, 337]) veins += seg(around(C, ang, 10), around(C, ang, rr(ang) - 3));
  a('fine', veins);
  a('vein', seg(around(C, 0, 3), around(C, 0, rr(0) - 1)) + seg(around(C, 90, 3), around(C, 90, rr(90) - 1)) + seg(around(C, 180, 3), around(C, 180, rr(180) - 1)) + seg(around(C, 270, 3), around(C, 270, rr(270) - 1)));
  a('rim', `M${P(whole.pts[1])}${whole.pts.slice(2).map((p) => `L${P(p)}`).join('')}Z`);
  a('rimfine', circle(C, 32));
  return out(layers);
};

// ---------------------------------------------------------------- 6. Middlesex leaf

const middlesex: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  // a lecture notebook page, slightly off true, with ruled lines, a margin and punched holes
  const pg = (x: number, y: number): Pt => {
    const dx = x - 50;
    const dy = y - 66;
    const c = Math.cos(rad(-2.5));
    const s = Math.sin(rad(-2.5));
    return [50 + dx * c - dy * s, 66 + dx * s + dy * c];
  };
  a('page', poly([pg(10, 6), pg(90, 6), pg(90, 126), pg(10, 126)]));
  let rules = '';
  for (let y = 22; y <= 118; y += 8) rules += seg(pg(12, y), pg(88, y));
  a('rule', rules);
  a('margin', seg(pg(25, 6), pg(25, 126)));
  let holes = '';
  for (const y of [22, 66, 110]) holes += circle(pg(17, y), 2.1);
  a('hole', holes);
  // a doodle in the margin of a bored student: a small star and a wavy underline
  a('doodle', open([pg(31, 112), pg(40, 109), pg(49, 113), pg(58, 109), pg(67, 112)]));
  a('doodle', poly([pg(80, 18), pg(81.5, 21.6), pg(85.4, 21.8), pg(82.3, 24.2), pg(83.4, 28), pg(80, 25.8), pg(76.6, 28), pg(77.7, 24.2), pg(74.6, 21.8), pg(78.5, 21.6)]));
  // the pressed leaf, lying across the rules
  a('stem', quad([42, 112], [44, 104], [46, 98]));
  const b = blade({ len: 76, wid: 44, peak: 0.42, q: 1.1, bend: 4, wobble: 0.06, seed: 6 }, [46, 100], 6);
  a('fill', b.outline);
  a('shade', b.half(-1));
  const veins = pinnate(b, 6, { from: 0.12, to: 0.8, climb: 0.16, reach: 0.8 });
  a('vein', b.midrib());
  a('vein', veins.map(veinPath).join(''));
  a('fine', veinlets(veins, [0.5, 0.78], 0.3));
  a('edge', b.outline);
  return out(layers);
};

// ---------------------------------------------------------------- 7. Spacers leaf

const spacers: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  a('stem', quad([50, 129], [49, 122], [50, 114]));
  const b = blade({ len: 100, wid: 72, peak: 0.45, q: 1.0, seed: 31, wobble: 0.02 }, [50, 116], 0);
  // clean negative space: arched openings, rows stepping down the blade like a floor plan.
  // The fill is even-odd, so every sub-path is a window.
  const slot = (x0: number, y0: number, w: number, h: number) => `M${f(x0)} ${f(y0)}h${f(w)}v${f(h)}h${f(-w)}Z`;
  const holes: string[] = [];
  // paired openings of different sizes, a plan of rooms: tall, wide, tall
  for (const [x, y, w, h] of [[6, 92, 6, 12], [6, 70, 6, 16], [18, 74, 8, 12], [6, 46, 6, 16], [18, 52, 10, 8]] as const) {
    holes.push(slot(50 + x, y, w, h), slot(50 - x - w, y, w, h));
  }
  a('fill', b.outline + holes.join(''));
  a('edge', b.outline);
  a('vein', b.midrib(0.02, 0.92));
  a('edge', holes.join(''));
  // a small gold survey mark at the tip: a place a stand would go
  a('gold', seg([46, 28], [54, 28]) + seg([50, 24], [50, 32]));
  return out(layers);
};

// ---------------------------------------------------------------- 8. Mallathon leaf

/** A four by three stroke font, enough for the patch. */
const GLYPHS: Record<string, Pt[][]> = {
  M: [[[0, 4], [0, 0], [1.5, 2.2], [3, 0], [3, 4]]],
  A: [[[0, 4], [1.5, 0], [3, 4]], [[0.6, 2.8], [2.4, 2.8]]],
  L: [[[0, 0], [0, 4], [3, 4]]],
  T: [[[0, 0], [3, 0]], [[1.5, 0], [1.5, 4]]],
  H: [[[0, 0], [0, 4]], [[3, 0], [3, 4]], [[0, 2], [3, 2]]],
  O: [[[0, 0], [3, 0], [3, 4], [0, 4], [0, 0]]],
  N: [[[0, 4], [0, 0], [3, 4], [3, 0]]],
  '2': [[[0, 0.6], [1, 0], [2.4, 0], [3, 1], [0, 4], [3, 4]]],
  '6': [[[2.8, 0.2], [1.4, 0], [0, 1.6], [0, 3.2], [1, 4], [2.4, 4], [3, 3.2], [3, 2.4], [2.4, 2], [0.4, 2.2]]],
  "'": [[[0.6, 0], [0, 1.4]]],
};
function stitchText(text: string, centre: Pt, h: number, gap = 0.55): string {
  const sc = h / 4;
  const w = 3 * sc;
  const total = text.length * w + (text.length - 1) * gap * sc * 1.5;
  let x = centre[0] - total / 2;
  let d = '';
  for (const ch of text) {
    for (const stroke of GLYPHS[ch] ?? []) {
      d += `M${f(x + stroke[0][0] * sc)} ${f(centre[1] - h / 2 + stroke[0][1] * sc)}`;
      for (const p of stroke.slice(1)) d += `L${f(x + p[0] * sc)} ${f(centre[1] - h / 2 + p[1] * sc)}`;
    }
    x += w + gap * sc * 1.5;
  }
  return d;
}

const mallathon: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  a('stem', quad([50, 129], [49, 122], [50, 114]));
  const b = blade({ len: 98, wid: 70, peak: 0.42, q: 0.95, wobble: 0.06, seed: 26 }, [50, 117], 0);
  a('fill', b.outline);
  a('shade', b.half(1));
  const veins = pinnate(b, 6, { from: 0.1, to: 0.7, climb: 0.16, reach: 0.82 });
  a('vein', b.midrib(0, 0.95));
  a('vein', veins.map(veinPath).join(''));
  a('fine', veinlets(veins, [0.5, 0.78], 0.3));
  a('edge', b.outline);
  // the sew-on patch: merrowed edge, felt face, running stitch, lettering in thread
  const C: Pt = [50, 74];
  a('patchshadow', circle([C[0] + 0.8, C[1] + 1.2], 22.4));
  a('patch', circle(C, 22));
  a('thread', circle(C, 21.2));
  a('stitch', circle(C, 18.2));
  a('thread', stitchText('MALLATHON', [C[0], C[1] - 3.2], 4.4));
  a('thread', stitchText("'26", [C[0], C[1] + 5.4], 4.4));
  // one tiny heart under the year, stitched
  const h: Pt = [C[0], C[1] + 13];
  a('thread', `M${P([h[0], h[1] + 1.8])}L${P([h[0] - 2.2, h[1] - 0.2])}Q${P([h[0] - 2.4, h[1] - 1.8])} ${P([h[0] - 1, h[1] - 1.6])}L${P([h[0], h[1] - 0.6])}L${P([h[0] + 1, h[1] - 1.6])}Q${P([h[0] + 2.4, h[1] - 1.8])} ${P([h[0] + 2.2, h[1] - 0.2])}Z`);
  return out(layers);
};

// ---------------------------------------------------------------- 9. Fins and Furs leaf

const finsandfurs: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  a('stem', quad([50, 129], [49, 124], [50, 118]));
  const b = blade({ len: 74, wid: 62, peak: 0.4, q: 1.25, bend: 5, wobble: 0.03, seed: 52 }, [50, 119], 0);
  a('teal', b.outline);
  a('shade', b.half(-1));
  const veins = pinnate(b, 6, { from: 0.28, to: 0.84, climb: 0.14, reach: 0.82 });
  a('vein', b.midrib());
  a('fine', veins.map(veinPath).join(''));
  a('edge', b.outline);
  // the tip curls into a tail fin: two lobes, a notch, and fine rays
  const T = b.tip;
  const lerp = (p: Pt, q: Pt, t: number) => lerpPt(p, q, t);
  const L1: Pt = [T[0] - 15, T[1] - 28];
  const L2: Pt = [T[0] + 17, T[1] - 30];
  const N: Pt = [T[0] + 1, T[1] - 17];
  const fin = `M${P(T)}Q${P([T[0] - 8, T[1] - 8])} ${P([T[0] - 12, T[1] - 19])}Q${P([T[0] - 16, T[1] - 24])} ${P(L1)}Q${P([T[0] - 3, T[1] - 22])} ${P(N)}Q${P([T[0] + 6, T[1] - 27])} ${P(L2)}Q${P([T[0] + 16, T[1] - 16])} ${P([T[0] + 7, T[1] - 7])}Q${P([T[0] + 3, T[1] - 3])} ${P(T)}Z`;
  a('teal', fin);
  a('shade', fin);
  a('fine', seg(lerp(T, L1, 0.3), lerp(T, L1, 1)) + seg(lerp(T, N, 0.3), lerp(T, N, 1)) + seg(lerp(T, L2, 0.3), lerp(T, L2, 1)) + seg(lerp(T, [T[0] - 14, T[1] - 14], 0.4), [T[0] - 12, T[1] - 24]) + seg(lerp(T, [T[0] + 14, T[1] - 14], 0.4), [T[0] + 13, T[1] - 25]));
  a('edge', fin);
  // a paw print where the veins end near the stem: one pad and four toes
  const pad: Pt = [50, 100];
  a('fur', `M${P([pad[0] - 6.5, pad[1] + 4])}Q${P([pad[0] - 7, pad[1] - 3])} ${P([pad[0], pad[1] - 4])}Q${P([pad[0] + 7, pad[1] - 3])} ${P([pad[0] + 6.5, pad[1] + 4])}Q${P([pad[0] + 3, pad[1] + 8])} ${P([pad[0], pad[1] + 6.5])}Q${P([pad[0] - 3, pad[1] + 8])} ${P([pad[0] - 6.5, pad[1] + 4])}Z`);
  const toes: Pt[] = [[pad[0] - 11, pad[1] - 5], [pad[0] - 4.2, pad[1] - 12], [pad[0] + 4.2, pad[1] - 12], [pad[0] + 11, pad[1] - 5]];
  for (const t of toes) {
    a('fine', seg(pad, t));
    a('fur', ellipse(t, 2.7, 3.4, angleTo(pad, t)));
  }
  return out(layers);
};
const angleTo = (a: Pt, b: Pt) => (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI;

export const refs: Record<string, Draw> = { goldleaf, lily, jewel, mercedes, bmw, middlesex, spacers, mallathon, finsandfurs };
