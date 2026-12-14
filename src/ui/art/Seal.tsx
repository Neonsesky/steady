import { sealGlyphs, SEAL_IDS } from './sealGlyphs';
import './art.css';

export interface SealProps {
  /** Seal id from src/content/seals.ts. Unknown ids get a glyph by hash. */
  id: string;
  /** Earned seals are gold foil; locked ones are a blind deboss in the surface. */
  earned?: boolean;
  size?: number;
  /** Play the stamp-in once: press, then one sheen across the foil. */
  stamp?: boolean;
  /** Accessible name, usually the seal's name. */
  title?: string;
  class?: string;
}

let uid = 0;

const TAU = Math.PI * 2;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Scalloped rim: 24 shallow lobes with a slight hand wobble. */
function rim(): string {
  const pts: string[] = [];
  const N = 96;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    const r = 54.4 - 2.4 * Math.abs(Math.sin(a * 12)) + 0.5 * Math.sin(a * 3 + 0.6);
    pts.push(`${r1(60 + r * Math.cos(a))} ${r1(60 + r * Math.sin(a))}`);
  }
  return `M${pts.join('L')}Z`;
}
const RIM = rim();

function hashIndex(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % SEAL_IDS.length;
}

const BEADS = Array.from({ length: 48 }, (_, i) => {
  const a = (i / 48) * TAU;
  return [r1(60 + 45.8 * Math.cos(a)), r1(60 + 45.8 * Math.sin(a))] as const;
});

export function Seal({ id, earned = true, size = 96, stamp = false, title, class: cls }: SealProps) {
  const n = ++uid;
  const foil = `foil${n}`;
  const dish = `dish${n}`;
  const sheen = `sheen${n}`;
  const clip = `sealclip${n}`;
  const glyph = (sealGlyphs[id] ?? sealGlyphs[SEAL_IDS[hashIndex(id)]])();
  const classes = ['seal', earned ? 'seal--earned' : 'seal--locked', stamp && earned ? 'seal--stamp' : '', cls ?? '']
    .filter(Boolean)
    .join(' ');
  return (
    <svg
      class={classes}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : 'true'}
      focusable="false"
    >
      {earned ? (
        <defs>
          {/* The only gradients in the product: tone-only, gold to gold. */}
          <linearGradient id={foil} x1="14" y1="8" x2="106" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-color="var(--gold-hi)" />
            <stop offset="0.28" stop-color="var(--gold)" />
            <stop offset="0.5" stop-color="var(--gold-hi)" />
            <stop offset="0.74" stop-color="var(--gold)" />
            <stop offset="1" stop-color="var(--gold-lo)" />
          </linearGradient>
          <linearGradient id={dish} x1="30" y1="24" x2="92" y2="98" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-color="var(--gold-lo)" />
            <stop offset="0.55" stop-color="var(--gold)" />
            <stop offset="1" stop-color="var(--gold-hi)" />
          </linearGradient>
          <linearGradient id={sheen} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="var(--gold-hi)" stop-opacity="0" />
            <stop offset="0.5" stop-color="var(--gold-hi)" stop-opacity="0.9" />
            <stop offset="1" stop-color="var(--gold-hi)" stop-opacity="0" />
          </linearGradient>
          <clipPath id={clip}>
            <path d={RIM} />
          </clipPath>
        </defs>
      ) : null}

      {earned ? (
        <g class="seal__body">
          <path class="seal__rim-shadow" d={RIM} transform="translate(0 1.6)" />
          <path d={RIM} fill={`url(#${foil})`} />
          <path class="seal__rim-line" d={RIM} />
          {BEADS.map(([x, y], i) => (
            <circle key={i} class="seal__bead" cx={x} cy={y} r="0.9" />
          ))}
          <circle class="seal__ring-hi" cx="60" cy="61.2" r="40" />
          <circle class="seal__ring-lo" cx="60" cy="60" r="40" />
          <circle cx="60" cy="60" r="37.6" fill={`url(#${dish})`} />
          <g class="seal__glyph" transform="translate(60 60) scale(1.22)">
            <g class="seal__glyph-hi" transform="translate(0 1.1)">{glyph}</g>
            <g class="seal__glyph-ink">{glyph}</g>
          </g>
          <g clip-path={`url(#${clip})`}>
            <rect class="seal__sheen" x="-40" y="-10" width="52" height="140" fill={`url(#${sheen})`} transform="skewX(-18)" />
          </g>
        </g>
      ) : (
        <g class="seal__blind">
          <path class="seal__blind-hi" d={RIM} transform="translate(0.8 1.2)" />
          <path class="seal__blind-lo" d={RIM} transform="translate(-0.6 -0.8)" />
          <path class="seal__blind-face" d={RIM} />
          <circle class="seal__blind-ring-hi" cx="60" cy="61" r="40" />
          <circle class="seal__blind-ring-lo" cx="60" cy="60" r="40" />
          <g class="seal__blind-glyph" transform="translate(60 60) scale(1.22)">
            <g class="seal__blind-glyph-hi" transform="translate(0.8 1.2)">{glyph}</g>
            <g class="seal__blind-glyph-lo">{glyph}</g>
          </g>
        </g>
      )}
    </svg>
  );
}
