import { leafShape } from './leafGeometry';
import './art.css';

export type SprigLevel = 'full' | 'min' | 'none';

export interface SprigRingProps {
  /** One entry per habit, up to 10. Order runs clockwise from the base of the stem. */
  leaves: { level: SprigLevel; label?: string }[];
  /** Width and height in px. */
  size?: number;
  /** 0..1 draws the stem in. Defaults to the share of habits done (min counts half). */
  progress?: number;
  /** Accessible name; a text equivalent is generated when omitted. */
  title?: string;
  class?: string;
}

const CX = 100;
const CY = 100;
const R = 62;
const START = 108; // degrees, clockwise from +x: lower left
const SWEEP = 318; // leaves a small gap at the bottom, like a sprig laid in a circle
const rad = (d: number) => (d * Math.PI) / 180;
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Stem radius wobbles a little so the ring reads as drawn, not compassed. */
const radiusAt = (deg: number) => R + 2.1 * Math.sin(rad(deg) * 2.3 + 1) + 1.3 * Math.sin(rad(deg) * 5.1);
const pointAt = (deg: number, dr = 0) => {
  const rr = radiusAt(deg) + dr;
  return { x: CX + rr * Math.cos(rad(deg)), y: CY + rr * Math.sin(rad(deg)) };
};

function stemPath(): string {
  const pts: { x: number; y: number }[] = [];
  for (let d = START; d <= START + SWEEP + 0.01; d += 6) pts.push(pointAt(d));
  let out = `M${r2(pts[0].x)} ${r2(pts[0].y)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2;
    const my = (pts[i].y + pts[i + 1].y) / 2;
    out += `Q${r2(pts[i].x)} ${r2(pts[i].y)} ${r2(mx)} ${r2(my)}`;
  }
  const last = pts[pts.length - 1];
  out += `L${r2(last.x)} ${r2(last.y)}`;
  return out;
}

const STEM = stemPath();

function summary(leaves: SprigRingProps['leaves']): string {
  const full = leaves.filter((l) => l.level === 'full').length;
  const min = leaves.filter((l) => l.level === 'min').length;
  const bits = [`${full} of ${leaves.length} habits done`];
  if (min) bits.push(`${min} at the minimum`);
  return bits.join(', ');
}

export function SprigRing({ leaves, size = 220, progress, title, class: cls }: SprigRingProps) {
  const items = leaves.slice(0, 10);
  const n = items.length || 1;
  const done = items.reduce((a, l) => a + (l.level === 'full' ? 1 : l.level === 'min' ? 0.5 : 0), 0);
  const drawn = Math.max(0, Math.min(1, progress ?? done / n));
  const scale = n <= 6 ? 0.66 : n <= 8 ? 0.56 : 0.5; // W2a: smaller leaves keep the ring legible and the centre free for figures

  const end = pointAt(START + SWEEP);
  const endTan = rad(START + SWEEP + 90);
  // curl: tip continues along the tangent and turns inward
  const curl =
    `M${r2(end.x)} ${r2(end.y)}` +
    `q${r2(Math.cos(endTan) * 9 - Math.cos(rad(START + SWEEP)) * 1)} ${r2(Math.sin(endTan) * 9 - Math.sin(rad(START + SWEEP)) * 1)} ` +
    `${r2(Math.cos(endTan) * 11 - Math.cos(rad(START + SWEEP)) * 7)} ${r2(Math.sin(endTan) * 11 - Math.sin(rad(START + SWEEP)) * 7)}`;
  const base = pointAt(START);
  const baseTan = rad(START - 90 + 180); // backward tangent: the cut end
  const cut = `M${r2(base.x)} ${r2(base.y)}l${r2(Math.cos(baseTan) * 9)} ${r2(Math.sin(baseTan) * 9)}`;

  return (
    <svg
      class={cls ? `sprig ${cls}` : 'sprig'}
      width={size}
      height={size}
      viewBox="-6 -6 212 212"
      style={{ '--progress': drawn } as Record<string, number>}
      role="img"
      aria-label={title ?? summary(items)}
      focusable="false"
    >
      <path class="sprig__track" d={STEM} />
      <path class="sprig__track" d={cut} />
      <path class="sprig__stem" d={STEM} pathLength="1" />
      <path class="sprig__stem sprig__stem--cut" d={cut} />
      <path class="sprig__curl" d={curl} />
      {items.map((l, i) => {
        const t = (i + 0.7) / (n + 0.1);
        const deg = START + SWEEP * Math.min(0.97, t * 0.96 + 0.015);
        const outside = i % 2 === 0;
        const p = pointAt(deg, outside ? 1 : -1);
        const dir = outside ? deg + 28 : deg + 152;
        const rot = dir + 90;
        const shape = leafShape(i * 11 + 5);
        const fill = l.level === 'full' ? 1 : l.level === 'min' ? 0.5 : 0;
        const state = l.level === 'full' ? 'steady' : 'partial';
        const clip = `sp${i}-${n}-${Math.round(size)}`;
        return (
          <g
            key={i}
            class={`leaf leaf--${state} sprig__leaf`}
            data-level={l.level}
            style={{ '--fill': fill, '--i': i } as Record<string, number>}
            transform={`translate(${r2(p.x)} ${r2(p.y)}) rotate(${r2(rot)}) scale(${scale})`}
          >
            <defs>
              <clipPath id={clip}>
                <path d={shape.outline} />
              </clipPath>
            </defs>
            <g clip-path={`url(#${clip})`}>
              <rect class="leaf__fill" x="-30" y="-58" width="60" height="64" />
            </g>
            <path class="leaf__edge" d={shape.outline} />
            <path class="leaf__rib" d={shape.midrib} pathLength="1" />
            <path class="leaf__veins" d={shape.veins} pathLength="1" />
          </g>
        );
      })}
      <circle class="sprig__bud" cx={r2(end.x + (Math.cos(endTan) * 11 - Math.cos(rad(START + SWEEP)) * 7))} cy={r2(end.y + (Math.sin(endTan) * 11 - Math.sin(rad(START + SWEEP)) * 7))} r="2.4" />
    </svg>
  );
}
