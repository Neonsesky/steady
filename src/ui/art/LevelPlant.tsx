import type { ComponentChildren } from 'preact';
import './art.css';

export interface LevelPlantProps {
  /** 0..9: Seed, Root, Sprout, Leaf, Stem, Bud, Bloom, Grove, Evergreen, Steady. */
  level: number;
  size?: number;
  /** 0..1 draws the specimen in with stroke-dashoffset. Default fully drawn. */
  draw?: number;
  /** Not reached yet: quiet and dashed. */
  locked?: boolean;
  title?: string;
  class?: string;
}

const NAMES = ['Seed', 'Root', 'Sprout', 'Leaf', 'Stem', 'Bud', 'Bloom', 'Grove', 'Evergreen', 'Steady'];

/** Every stroke is a path with pathLength 1 so the whole specimen can draw in. */
const P = ({ d }: { d: string }) => <path d={d} pathLength="1" />;

/** A leaf with a midrib, base at the origin, pointing up, then placed and rotated. */
function Lf({ x, y, a, l, w = 0.4 }: { x: number; y: number; a: number; l: number; w?: number }) {
  const hw = l * w;
  const d = `M0 0C${hw} ${-l * 0.2} ${hw * 1.05} ${-l * 0.7} 0 ${-l}C${-hw * 1.05} ${-l * 0.7} ${-hw} ${-l * 0.2} 0 0Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <P d={d} />
      <P d={`M0 -1V${-l * 0.78}`} />
    </g>
  );
}

/** Eight rounded petals and a centre, drawn as one flower head. */
function Head({ x, y, r = 1, petals = 8 }: { x: number; y: number; r?: number; petals?: number }) {
  const step = 360 / petals;
  const petal = `M0 -4C-7 -10 -6.5 -21 0 -26C6.5 -21 7 -10 0 -4Z`;
  return (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      {Array.from({ length: petals }, (_, i) => (
        <g key={i} transform={`rotate(${i * step + 4})`}>
          <P d={petal} />
        </g>
      ))}
      <circle cx="0" cy="0" r="4.2" />
      <P d="M-1.6 -1.2h.01M1.8 -1.6h.01M0 1.8h.01" />
    </g>
  );
}

const Soil = ({ y, w = 38 }: { y: number; w?: number }) => (
  <g class="plant__ground">
    <path d={`M${60 - w} ${y}H${60 + w}`} />
    <path d={`M${60 - w + 6} ${y + 6}h.01M${60 + w - 10} ${y + 5}h.01M${60 - 14} ${y + 9}h.01M${60 + 18} ${y + 10}h.01`} />
  </g>
);

const Roots = ({ y, spread = 1 }: { y: number; spread?: number }) => (
  <>
    <P d={`M60 ${y}C58 ${y + 12} 63 ${y + 20 * spread} 58 ${y + 31 * spread}`} />
    <P d={`M59.5 ${y + 8}L${46} ${y + 14 * spread}M${60.5} ${y + 14}L${73} ${y + 20 * spread}M58.6 ${y + 22 * spread}L${49} ${y + 27 * spread}M${60.4} ${y + 24 * spread}L${69} ${y + 30 * spread}`} />
    <P d={`M46 ${y + 14 * spread}l-6 2M73 ${y + 20 * spread}l5 3M49 ${y + 27 * spread}l-5 1`} />
  </>
);

function Drawing({ level }: { level: number }): ComponentChildren {
  switch (level) {
    case 0:
      return (
        <>
          <g transform="translate(60 112) scale(1.55) translate(-60 -119)">
            <P d="M60 100C74 108 76 126 60 138C44 126 46 108 60 100Z" />
            <P d="M60 105C56 115 56 126 60 134" />
            <P d="M66 112c3 3 4 7 3 11" />
          </g>
          <Soil y={142} w={38} />
        </>
      );
    case 1:
      return (
        <>
          <P d="M60 76C68 80 70 92 60 100C50 92 52 80 60 76Z" />
          <P d="M60 79C57 85 57 92 60 97" />
          <Soil y={102} w={36} />
          <P d="M60 100C58 112 63 124 58 140" />
          <P d="M59.5 110L46 117M60.5 116L74 123M58.8 127L48 133M60 130L69 137" />
          <P d="M46 117l-6 2M74 123l5 3M48 133l-5 1M69 137l4 3" />
        </>
      );
    case 2:
      return (
        <>
          <Soil y={104} />
          <P d="M60 104C60 92 58 82 60 70" />
          <Lf x={60} y={72} a={-58} l={26} w={0.42} />
          <Lf x={60} y={72} a={62} l={26} w={0.42} />
          <P d="M60 104C58 114 62 122 58 134" />
          <P d="M59 112L49 118M60 119L70 124M58.4 128L51 132" />
        </>
      );
    case 3:
      return (
        <>
          <Soil y={110} />
          <P d="M60 110C59 90 61 70 60 50" />
          <Lf x={60} y={98} a={-64} l={25} />
          <Lf x={60} y={92} a={66} l={25} />
          <Lf x={60} y={74} a={-48} l={24} />
          <Lf x={60} y={68} a={50} l={24} />
          <Lf x={60} y={50} a={0} l={26} w={0.36} />
          <P d="M60 110C58 120 62 128 58 138" />
          <P d="M59 118L50 123M60 125L69 129" />
        </>
      );
    case 4:
      return (
        <>
          <Soil y={118} />
          <P d="M60 118C58 92 63 62 60 24" />
          <Lf x={60} y={106} a={64} l={27} />
          <Lf x={59.5} y={92} a={-62} l={27} />
          <Lf x={61} y={76} a={56} l={25} />
          <Lf x={61} y={60} a={-54} l={24} />
          <Lf x={60.5} y={44} a={44} l={19} />
          <Lf x={60} y={24} a={-6} l={22} w={0.36} />
          <P d="M60 118C59 126 62 132 58 140" />
          <P d="M59.4 125L51 129M60.6 130L68 133" />
        </>
      );
    case 5:
      return (
        <>
          <Soil y={118} />
          <P d="M60 118C58 94 63 70 60 46" />
          <Lf x={60} y={104} a={62} l={26} />
          <Lf x={59.6} y={88} a={-60} l={26} />
          <Lf x={61} y={72} a={50} l={21} />
          <Lf x={60.6} y={60} a={-48} l={20} />
          <P d="M60 46C48 40 47 24 60 11C73 24 72 40 60 46Z" />
          <P d="M60 46C52 47 47 41 47.6 34M60 46C68 47 73 41 72.4 34" />
          <P d="M60 43C57 33 58 23 60 15" />
          <P d="M60 118C59 126 62 132 58 140" />
          <P d="M59.4 125L51 129M60.6 130L68 133" />
        </>
      );
    case 6:
      return (
        <>
          <Soil y={124} />
          <P d="M60 124C58 106 62 92 60 82" />
          <Lf x={60} y={112} a={66} l={28} />
          <Lf x={59.6} y={98} a={-62} l={28} />
          <Head x={60} y={56} r={0.92} />
          <P d="M60 124C59 131 62 136 58 142" />
        </>
      );
    case 7:
      return (
        <>
          <Soil y={128} w={46} />
          <P d="M60 128C58 104 63 70 60 46" />
          <Lf x={60} y={112} a={62} l={24} />
          <Lf x={59.5} y={96} a={-60} l={24} />
          <Lf x={61} y={80} a={52} l={20} />
          <Lf x={60.6} y={64} a={-50} l={18} />
          <Lf x={60} y={46} a={0} l={20} w={0.36} />
          <P d="M32 128C31 112 36 96 33 74" />
          <Lf x={32} y={108} a={-58} l={19} />
          <Lf x={34} y={94} a={56} l={18} />
          <Lf x={33} y={74} a={-4} l={18} w={0.36} />
          <P d="M90 128C91 116 87 106 90 92" />
          <Lf x={90.4} y={114} a={58} l={15} />
          <Lf x={89.6} y={104} a={-56} l={14} />
          <Lf x={90} y={92} a={4} l={15} w={0.36} />
          <P d="M18 128q2-10 5-16M104 128q-2-9-5-14M46 128q0-8 3-13" />
        </>
      );
    case 8:
      return (
        <>
          <Soil y={140} />
          <P d="M60 140V22M60 22V12" />
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const y = 36 + k * 17;
            const w = 11 + k * 5.2;
            return (
              <g key={k}>
                <P d={`M60 ${y}C${60 - w * 0.4} ${y + 1} ${60 - w * 0.9} ${y + 4} ${60 - w} ${y + 12}`} />
                <P d={`M60 ${y}C${60 + w * 0.4} ${y + 1} ${60 + w * 0.9} ${y + 4} ${60 + w} ${y + 12}`} />
                <P d={`M${60 - w * 0.55} ${y + 3}l-1.5 6M${60 - w * 0.8} ${y + 6}l-1.5 6M${60 + w * 0.55} ${y + 3}l1.5 6M${60 + w * 0.8} ${y + 6}l1.5 6`} />
              </g>
            );
          })}
        </>
      );
    default:
      return (
        <>
          <path class="plant__ring" d="M60 12A66 66 0 1 1 18 132" pathLength="1" />
          <Soil y={118} w={30} />
          <P d="M60 118C58 94 63 74 60 59" />
          <Lf x={60} y={106} a={64} l={24} />
          <Lf x={59.6} y={92} a={-62} l={24} />
          <Lf x={61} y={78} a={54} l={20} />
          <Lf x={60.6} y={66} a={-50} l={18} />
          <P d="M60.6 82C70 76 76 68 80 58" />
          <P d="M80 58C74 56 72 48 77 42C82 48 84 54 80 58Z" />
          <Head x={60} y={38} r={0.74} />
          <Roots y={118} />
        </>
      );
  }
}

export function LevelPlant({ level, size = 120, draw = 1, locked = false, title, class: cls }: LevelPlantProps) {
  const n = Math.max(0, Math.min(9, Math.round(level)));
  const label = title ?? `${NAMES[n]}, level ${n + 1} of 10`;
  return (
    <svg
      class={['plant', locked ? 'plant--locked' : '', cls ?? ''].filter(Boolean).join(' ')}
      width={size}
      height={Math.round((size * 160) / 120)}
      viewBox="0 0 120 160"
      style={{ '--draw': draw } as Record<string, number>}
      role="img"
      aria-label={label}
      focusable="false"
    >
      <Drawing level={n} />
    </svg>
  );
}

export const LEVEL_NAMES = NAMES;
