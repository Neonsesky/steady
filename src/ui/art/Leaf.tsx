import { leafShape } from './leafGeometry';
import './art.css';

export type LeafState = 'full' | 'steady' | 'gentle' | 'partial' | 'missed' | 'future' | 'grace';

export interface LeafProps {
  /** How the day ended. `partial` draws an outline with the fill rising from the stem. */
  state?: LeafState;
  /** 0..1. Defaults by state: full/steady/gentle/grace = 1, partial = 0.5, others 0. */
  fill?: number;
  /** Width in px. Height follows (about 1.37 x). */
  size?: number;
  /** Day index (1..75). Seeds the shape so the herbarium looks hand-pressed. */
  day?: number;
  /** Play the 600 ms press when a day becomes steady. */
  press?: boolean;
  /** Accessible name. Omit when a parent supplies it (herbarium cells do). */
  title?: string;
  class?: string;
}

let uid = 0;

const defaultFill: Record<LeafState, number> = {
  full: 1,
  steady: 1,
  gentle: 1,
  grace: 1,
  partial: 0.5,
  missed: 0,
  future: 0,
};

export function Leaf({ state = 'steady', fill, size = 40, day = 1, press = false, title, class: cls }: LeafProps) {
  const shape = leafShape(day * 7 + 3, { soft: state === 'gentle' });
  const amount = Math.max(0, Math.min(1, fill ?? defaultFill[state]));
  const id = `lf${++uid}`;
  const small = size < 30;
  const height = Math.round((size * 66) / 48);
  const classes = ['leaf', `leaf--${state}`, press ? 'leaf--press' : '', small ? 'leaf--small' : '', cls ?? '']
    .filter(Boolean)
    .join(' ');
  return (
    <svg
      class={classes}
      width={size}
      height={height}
      viewBox="-24 -57 48 66"
      style={{ '--fill': amount } as Record<string, number>}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : 'true'}
      focusable="false"
    >
      <defs>
        <clipPath id={id}>
          <path d={shape.outline} />
        </clipPath>
      </defs>
      <g transform={`rotate(${shape.tilt.toFixed(1)})`}>
        <path class="leaf__ink" d={shape.outline} />
        <g clip-path={`url(#${id})`}>
          <rect class="leaf__fill" x="-30" y="-58" width="60" height="64" />
        </g>
        <path class="leaf__petiole" d={shape.petiole} />
        <path class="leaf__edge" d={shape.outline} />
        {state !== 'future' ? (
          <>
            <path class="leaf__rib" d={shape.midrib} pathLength="1" />
            {!small && <path class="leaf__veins" d={shape.veins} pathLength="1" />}
          </>
        ) : null}
      </g>
    </svg>
  );
}
