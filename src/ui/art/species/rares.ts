/**
 * Specials: very rare, one fixed day each. Unique art, gold foil.
 */
import type { Draw } from './foliage';
import { order, petalRing, recolour, sprigLeaf } from './blooms';
import { type Pt, blade, circle, ellipse, f, layerSet, lerpPt, mesh, open, pinnate, quad, rng, seg, stemPts, veinPath, veinlets, curve, line } from './kit';

type Add = (k: string, d: string) => void;
void 0;
const rad = (d: number) => (d * Math.PI) / 180;
const around = (c: Pt, deg: number, r: number): Pt => [c[0] + Math.sin(rad(deg)) * r, c[1] - Math.cos(rad(deg)) * r];
const sorted = (l: { k: string; d: string }[]) => l.slice().sort((a, b) => order(a.k) - order(b.k)) as ReturnType<Draw>;

const sprout: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  // seed husk, stem, two seed leaves, two true leaves, and the first thread of root
  const husk = ellipse([50, 112], 9, 6, -10);
  a('goldfill', husk); a('edge', husk); a('gold', husk);
  a('stem', quad([50, 108], [47, 86], [50, 60]));
  a('fine', open([[50, 118], [46, 124], [44, 128]]) + open([[52, 118], [56, 124], [60, 127]]) + open([[47, 122], [41, 124], [37, 123]]));
  for (const [ang, w] of [[-72, 1], [70, 1]] as const) {
    const b = blade({ len: 30, wid: 15, peak: 0.55, q: 0.8, seed: ang }, [49, 84], ang);
    a('goldfill', b.outline); a('shade', b.half(w)); a('vein', b.midrib(0.05, 0.8)); a('edge', b.outline); a('gold', b.outline);
  }
  for (const [ang, seed] of [[-30, 3], [34, 6]] as const) {
    const b = blade({ len: 38, wid: 22, peak: 0.45, q: 0.95, teeth: 9, depth: 0.1, seed }, [50, 62], ang);
    a('fill', b.outline); a('shade', b.half(ang < 0 ? 1 : -1)); a('vein', b.midrib());
    a('fine', pinnate(b, 4, { from: 0.15, to: 0.7, climb: 0.18 }).map(veinPath).join(''));
    a('edge', b.outline); a('gold', b.outline);
  }
  return sorted(layers);
};

const clover4: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  const c: Pt = [50, 62];
  a('stem', quad([50, 128], [46, 104], c));
  for (const ang of [-45, 45, 135, 225]) {
    const b = blade({ len: 34, wid: 30, peak: 0.62, q: 0.7, notch: 6, seed: ang, wobble: 0.06 }, around(c, ang, 3), ang);
    a('fill', b.outline); a('shade', b.half(1)); a('fine', b.midrib(0.1, 0.8));
    const p1 = b.at(-9, 14); const p2 = b.at(0, 18); const p3 = b.at(9, 14);
    a('vein', `M${f(p1[0])} ${f(p1[1])}L${f(p2[0])} ${f(p2[1])}L${f(p3[0])} ${f(p3[1])}`);
    a('edge', b.outline); a('gold', b.outline);
  }
  a('core', circle(c, 3));
  a('dot', circle([c[0] - 1, c[1] - 1], 1));
  return sorted(layers);
};

const roots: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  a('stem', quad([50, 62], [52, 50], [50, 40]));
  for (const [ang, seed] of [[-48, 2], [46, 4]] as const) {
    const b = blade({ len: 30, wid: 16, peak: 0.45, q: 1.05, seed }, [50, 44], ang);
    a('fill', b.outline); a('shade', b.half(1)); a('vein', b.midrib()); a('edge', b.outline); a('gold', b.outline);
  }
  const top = blade({ len: 34, wid: 15, peak: 0.45, q: 1.1, seed: 8 }, [50, 42], 2);
  a('fill', top.outline); a('vein', top.midrib()); a('edge', top.outline); a('gold', top.outline);
  // the root system: a taproot and branching threads, thinner as it goes
  const rand = rng(61);
  const branch = (p: Pt, ang: number, len: number, w: number, depth: number) => {
    const pts: Pt[] = [p];
    let cur = p;
    let dir = ang;
    for (let i = 0; i < 4; i++) {
      dir += (rand() - 0.5) * 26;
      cur = around(cur, dir, len / 4);
      cur = [cur[0], Math.min(127, cur[1] + 0)];
      pts.push(cur);
    }
    a('stem', open(pts));
    a('dot', circle(pts[pts.length - 1], 1));
    if (depth > 0) {
      branch(pts[2], ang - 38, len * 0.62, w * 0.6, depth - 1);
      branch(pts[3], ang + 36, len * 0.55, w * 0.6, depth - 1);
    }
  };
  branch([50, 62], 180, 62, 2, 2);
  branch([49, 64], 150, 40, 1.4, 1);
  branch([51, 64], 212, 40, 1.4, 1);
  a('stem', open([[50, 62], [50, 80], [50, 100]]));
  return sorted(layers);
};

const moonflower: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  // a crescent moon behind a night bloom
  const crescent = `M${f(72)} ${f(14)}A30 30 0 1 0 ${f(86)} ${f(70)}A24 24 0 1 1 ${f(72)} ${f(14)}Z`;
  a('goldfill', crescent); a('gold', crescent);
  const stars: Pt[] = [[16, 22], [28, 10], [10, 52], [92, 100], [20, 116]];
  stars.forEach((p, i) => { a('dot', circle(p, 1.4 + (i % 2) * 0.5)); a('fine', seg([p[0] - 3, p[1]], [p[0] + 3, p[1]]) + seg([p[0], p[1] - 3], [p[0], p[1] + 3])); });
  a('stem', quad([50, 128], [44, 110], [48, 92]));
  const lb = blade({ len: 34, wid: 22, peak: 0.4, q: 0.9, notch: 5, seed: 5 }, [47, 108], -66);
  a('fill', lb.outline); a('shade', lb.half(1)); a('vein', lb.midrib()); a('edge', lb.outline);
  const c: Pt = [50, 66];
  petalRing(a, c, { n: 5, len: 34, wid: 38, kind: 'cream', shade: 'shade', peak: 0.72, q: 0.55, start: 0, seed: 5 });
  petalRing(a, c, { n: 5, len: 14, wid: 11, kind: 'goldfill', peak: 0.5, q: 0.9, start: 36, fine: false, seed: 1, gold: true });
  a('core', circle(c, 4));
  a('dot', circle([c[0] - 1.2, c[1] - 1.2], 1.2));
  return sorted(layers);
};

const acorn: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  const twig = stemPts([30, 128], [58, 22], -8, 20);
  a('stem', open(twig));
  for (const [idx, ang, flip] of [[6, -60, 1], [11, 62, -1]] as const) {
    const lobeMod = (t: number) => 0.55 + 0.6 * Math.pow(0.5 + 0.5 * Math.cos((t * 3.4 + 0.1) * Math.PI * 2), 0.9);
    const b = blade({ len: 38, wid: 20, peak: 0.55, q: 0.9, mod: lobeMod, seed: idx }, twig[idx], ang);
    a('fill', b.outline); a('shade', b.half(flip as 1 | -1)); a('vein', b.midrib());
    a('fine', pinnate(b, 4, { from: 0.15, to: 0.7, climb: 0.15, reach: 0.85 }).map(veinPath).join(''));
    a('edge', b.outline); a('gold', b.outline);
  }
  // the acorn
  a('stem', quad(twig[13], [62, 44], [60, 52]));
  const nut = ellipse([60, 82], 15.5, 21, 0);
  a('stem', seg([60, 102], [60, 108]));
  a('goldfill', nut); a('shade', ellipse([64, 84], 10, 16, 0)); a('edge', nut); a('gold', nut);
  a('dot', ellipse([54, 74], 2, 6, 10));
  const cap = 'M41 64A19 13 0 0 1 79 64Q60 71 41 64Z';
  a('fill', cap); a('shade', cap); a('edge', cap); a('gold', cap);
  let hatch = '';
  for (let i = -3; i <= 3; i++) hatch += seg([60 + i * 5.4, 55], [60 + i * 5.9 + 3, 66]) + seg([60 + i * 5.4 + 5, 55], [60 + i * 5.9 - 2, 66]);
  a('fine', hatch);
  return sorted(layers);
};

const halfway: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  a('stem', quad([50, 128], [49, 120], [50, 112]));
  const b = blade({ len: 100, wid: 62, peak: 0.42, q: 1.0, seed: 38, teeth: 0 }, [50, 113], 0);
  a('fill', b.outline);
  a('shade', b.half(-1));
  a('goldfill', b.half(1));
  const veins = pinnate(b, 8, { from: 0.1, to: 0.78, climb: 0.15, reach: 0.82 });
  const left = veins.filter((_, i) => i % 2 === 1);
  const right = veins.filter((_, i) => i % 2 === 0);
  a('vein', left.map(veinPath).join(''));
  a('fine', veinlets(left, [0.5], 0.3));
  a('gvein', right.map(veinPath).join(''));
  a('gvein', veinlets(right, [0.5], 0.3));
  a('vein', b.midrib());
  a('edge', b.outline);
  a('gold', b.outline);
  return sorted(layers);
};

const fiddlehead: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  const spiral = (c: Pt, R: number, turns: number, tail: Pt, flip: 1 | -1) => {
    const pts: Pt[] = [];
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const th = t * turns * Math.PI * 2;
      const r = R * (1 - t * 0.92);
      pts.push([c[0] + flip * Math.cos(th + Math.PI) * r, c[1] + Math.sin(th + Math.PI) * r]);
    }
    return { pts, tail };
  };
  const s = spiral([50, 38], 24, 1.45, [50, 128], 1);
  const spine = [[50, 128], [47, 106], [52, 84], [50, 62], ...s.pts.slice().reverse().slice(0, 1)] as Pt[];
  const full: Pt[] = [...spine, ...s.pts.slice().reverse().slice(1)];
  const left: Pt[] = [];
  const right: Pt[] = [];
  const samples = full.length;
  for (let i = 0; i < samples; i++) {
    const p = full[i];
    const q = full[Math.min(samples - 1, i + 1)];
    const o = full[Math.max(0, i - 1)];
    const dx = q[0] - o[0]; const dy = q[1] - o[1]; const l = Math.hypot(dx, dy) || 1;
    const w = 2 + 4.5 * Math.sin(Math.PI * Math.min(1, (i / (samples - 1)) * 0.9)) * (1 - 0.7 * Math.pow(i / (samples - 1), 3));
    left.push([p[0] - (dy / l) * w, p[1] + (dx / l) * w]);
    right.push([p[0] + (dy / l) * w, p[1] - (dx / l) * w]);
  }
  const outline = `M${f(left[0][0])} ${f(left[0][1])}${curve(left)}${line(right.slice().reverse())}Z`;
  a('goldfill', outline); a('shade', outline); a('edge', outline); a('gold', outline);
  a('stem', open(full));
  let ticks = '';
  for (let i = 3; i < samples - 3; i += 2) ticks += seg(left[i], right[i]);
  a('fine', ticks);
  // two younger fronds still tightly curled
  for (const [c, flip] of [[[22, 98], -1], [[78, 90], 1]] as [Pt, 1 | -1][]) {
    const sp = spiral(c, 10, 1.3, c, flip);
    const pts = [[c[0] + flip * -4, 128] as Pt, [c[0] + flip * -2, 116] as Pt, ...sp.pts.slice().reverse()];
    a('stem', open(pts));
  }
  return sorted(layers);
};

const rosehip: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  const stem = stemPts([40, 128], [58, 20], -10, 24);
  a('stem', open(stem));
  // thorns
  for (const idx of [4, 8, 13]) { const p = stem[idx]; a('gold', seg(p, [p[0] + 5, p[1] + 3])); }
  for (const [idx, ang, seed] of [[10, -62, 1], [15, 60, 3], [19, -52, 5]] as const) sprigLeaf(a, stem[idx], ang, 26, 13, seed, 11);
  const hips: [Pt, Pt][] = [[[28, 74], [40, 96]], [[74, 66], [56, 90]], [[50, 36], [56, 60]]];
  hips.forEach(([c, from], i) => {
    a('stem', quad(from, lerpPt(from, c, 0.5), [c[0], c[1] - 12]));
    const e = ellipse(c, 11, 15, i * 14 - 10);
    a('rose2', e); a('shade', ellipse([c[0] + 3, c[1] + 3], 7, 10, 0)); a('edge', e); a('gold', e);
    a('dot', ellipse([c[0] - 4, c[1] - 4], 1.6, 4, 20));
    // calyx: five small points
    for (let k = 0; k < 5; k++) { const p = around([c[0], c[1] - 14], -80 + k * 40, 5); a('gold', seg([c[0], c[1] - 14], p)); }
  });
  return sorted(layers);
};

const honesty: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  const stem = stemPts([50, 128], [50, 16], 3, 20);
  a('stem', open(stem));
  const pods: [Pt, number, number][] = [[[50, 34], 24, 0], [[26, 76], 20, -18], [[74, 70], 18, 16]];
  pods.forEach(([c, r, tilt], i) => {
    if (i) a('stem', quad(stem[Math.round(i * 5 + 2)], lerpPt(stem[8], c, 0.6), [c[0], c[1] + r * 0.9]));
    const disc = ellipse(c, r * 0.76, r, tilt);
    a('cream', disc);
    a('shade', ellipse([c[0] + 2, c[1] + 2], r * 0.52, r * 0.78, tilt));
    a('edge', disc); a('gold', disc);
    const inner = ellipse(c, r * 0.5, r * 0.78, tilt);
    a('gold', inner);
    // the silver membrane with the seeds showing through
    a('fine', seg(around(c, tilt, -r * 0.78), around(c, tilt, r * 0.78)));
    for (let k = -2; k <= 2; k++) {
      const p = around(c, tilt, k * r * 0.3);
      a('dark', ellipse([p[0] - 3.2, p[1]], 1.6, 2.4, tilt));
      a('dark', ellipse([p[0] + 3.2, p[1]], 1.6, 2.4, tilt));
    }
  });
  return sorted(layers);
};

const crown: Draw = () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  const c: Pt = [50, 64];
  const R = 38;
  for (const side of [-1, 1] as const) {
    const arc = Array.from({ length: 25 }, (_, i) => around(c, side * (172 - i * 6.6), R));
    a('stem', open(arc));
    for (let i = 1; i < 24; i++) {
      const th = 172 - i * 6.6;
      const heading = side > 0 ? th - 90 : -th + 90;
      for (const out of [-1, 1] as const) {
        if ((i + (out > 0 ? 1 : 0)) % 2) continue;
        const b = blade({ len: 19 - i * 0.2, wid: 8.5, peak: 0.5, q: 1.15, seed: i * 3 + out + (side > 0 ? 40 : 0) }, arc[i], heading + out * 38);
        a('goldfill', b.outline); a('shade', b.half(1)); a('vein', b.midrib(0.05, 0.85)); a('edge', b.outline); a('gold', b.outline);
      }
    }
  }
  for (const [x, y] of [[44, 27], [56, 27], [50, 23]] as Pt[]) { a('rose2', circle([x, y], 3)); a('dot', circle([x - 0.8, y - 0.8], 0.8)); }
  const by = c[1] + R;
  const bow = `M50 ${f(by)}C40 ${f(by - 10)} 34 ${f(by + 4)} 44 ${f(by + 7)}C48 ${f(by + 8)} 49 ${f(by + 3)} 50 ${f(by)}C51 ${f(by + 3)} 52 ${f(by + 8)} 56 ${f(by + 7)}C66 ${f(by + 4)} 60 ${f(by - 10)} 50 ${f(by)}Z`;
  a('goldfill', bow); a('gold', bow);
  return sorted(layers);
};

// ---------------------------------------------------------------- private slots

/** Just-ours leaves: five foil-edged shapes, picked by a hash of the id so each one is always the same plant. */
const OURS_SHAPES = [
  { len: 98, wid: 58, peak: 0.4, q: 1.0, teeth: 0, bend: 3 },
  { len: 104, wid: 40, peak: 0.45, q: 1.3, teeth: 0, bend: -4 },
  { len: 92, wid: 66, peak: 0.34, q: 0.8, teeth: 0, bend: 0, baseW: 0.5 },
  { len: 100, wid: 56, peak: 0.45, q: 1.0, teeth: 11, depth: 0.09, bend: 2 },
  { len: 90, wid: 60, peak: 0.5, q: 0.7, teeth: 0, bend: -2 },
];
export function oursVariant(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return (h >>> 0) % OURS_SHAPES.length;
}
const ours = (variant: number): Draw => () => {
  const { layers, add } = layerSet();
  const a = add as Add;
  const sh = OURS_SHAPES[variant % OURS_SHAPES.length];
  a('stem', quad([50, 128], [49, 121], [50, 114]));
  const b = blade({ ...sh, seed: 70 + variant * 11 }, [50, 115], 0);
  a('goldfill', b.outline);
  a('shade', b.half(-1));
  const veins = pinnate(b, 7, { from: 0.1, to: 0.8, climb: 0.16, reach: 0.8 });
  a('gvein', veins.map(veinPath).join(''));
  a('gvein', veinlets(veins, [0.5], 0.28));
  a('vein', b.midrib());
  a('edge', b.outline);
  a('gold', b.outline);
  // a small foil heart pressed beside the stem: the leaf is for two
  const h: Pt = [70, 112];
  a('dot', `M${f(h[0])} ${f(h[1] + 5)}C${f(h[0] - 9)} ${f(h[1] - 2)} ${f(h[0] - 3)} ${f(h[1] - 9)} ${f(h[0])} ${f(h[1] - 4)}C${f(h[0] + 3)} ${f(h[1] - 9)} ${f(h[0] + 9)} ${f(h[1] - 2)} ${f(h[0])} ${f(h[1] + 5)}Z`);
  return sorted(layers);
};
export const oursDraw = (id: string): Draw => ours(oursVariant(id));

export const rares: Record<string, Draw> = {
  'sp-sprout': sprout, 'sp-clover4': clover4, 'sp-roots': roots, 'sp-moonflower': moonflower, 'sp-acorn': acorn,
  'sp-halfway': halfway, 'sp-fiddlehead': fiddlehead, 'sp-rosehip': rosehip, 'sp-honesty': honesty, 'sp-crown': crown,
};
void recolour; void petalRing; void mesh; void ellipse;
