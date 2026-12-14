import { useState } from 'preact/hooks';
import { smoothPath, runs } from './path';
import { useWidth } from './useWidth';
import './charts.css';

export interface LinePoint {
  /** Numeric x (day index, or day offset). */
  x: number;
  /** null = no data for that x (future day, no entry): the line breaks. */
  y: number | null;
  /** Row label for the hidden table and the readout, e.g. "Tue 9 Dec". */
  label: string;
}
export interface Dot { x: number; y: number }
export interface Tick { x: number; label: string }

export interface LineChartProps {
  points: LinePoint[];
  /** Faded raw points drawn under the line (weight dailies behind the average). */
  dots?: Dot[];
  yMin: number;
  yMax: number;
  yTicks: number[];
  xTicks: Tick[];
  /** x of the point to accent (today). */
  accentX?: number;
  formatY: (n: number) => string;
  /** Readout and table cell formatting. Defaults to formatY. */
  formatValue?: (n: number) => string;
  /** Accessible name; also describes the data in one sentence. */
  label: string;
  caption: string;
  valueHeader: string;
  height?: number;
}

const PAD = { top: 12, right: 22, bottom: 28, left: 40 };

export function LineChart(p: LineChartProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const height = p.height ?? 196;
  const fmt = p.formatValue ?? p.formatY;
  const real = p.points.filter((q) => q.y !== null) as (LinePoint & { y: number })[];

  const xs = [...p.points.map((q) => q.x), ...(p.dots ?? []).map((d) => d.x)];
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const innerW = Math.max(40, width - PAD.left - PAD.right);
  const innerH = height - PAD.top - PAD.bottom;
  // One point (day 1, a single weigh-in): centre it rather than pinning it to the left edge.
  const sx = (x: number) => PAD.left + (x1 === x0 ? innerW / 2 : ((x - x0) / (x1 - x0)) * innerW);
  const span = p.yMax - p.yMin || 1;
  const sy = (y: number) => PAD.top + innerH - ((Math.min(p.yMax, Math.max(p.yMin, y)) - p.yMin) / span) * innerH;

  const segments = runs(p.points).map((run) => run.map((q) => ({ x: sx(q.x), y: sy(q.y) })));
  const showDots = real.length > 0 && real.length <= 16;
  const accent = p.accentX !== undefined ? real.find((q) => q.x === p.accentX) : undefined;
  const active = hover !== null ? real[hover] : accent ?? real[real.length - 1];

  const pick = (clientX: number, el: SVGSVGElement) => {
    if (!real.length) return;
    const box = el.getBoundingClientRect();
    const px = clientX - box.left;
    let best = 0, dist = Infinity;
    real.forEach((q, i) => { const d = Math.abs(sx(q.x) - px); if (d < dist) { dist = d; best = i; } });
    setHover(best);
  };

  return (
    <figure class="lc" ref={ref}>
      <div class="lc__readout" aria-hidden="true">
        {active ? (
          <>
            <span class="lc__readout-label">{active.label}</span>
            <span class="lc__readout-value num">{fmt(active.y)}</span>
          </>
        ) : (
          <span class="lc__readout-label">&nbsp;</span>
        )}
      </div>
      <svg
        class="lc__svg"
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={p.label}
        onPointerMove={(e) => pick(e.clientX, e.currentTarget)}
        onPointerDown={(e) => pick(e.clientX, e.currentTarget)}
        onPointerLeave={() => setHover(null)}
      >
        {p.yTicks.map((t) => (
          <g key={t}>
            <line class="lc__grid" x1={PAD.left} x2={width - PAD.right} y1={sy(t)} y2={sy(t)} />
            <text class="lc__label" x={PAD.left - 8} y={sy(t)} text-anchor="end" dominant-baseline="central">{p.formatY(t)}</text>
          </g>
        ))}
        {p.xTicks.map((t, i) => (
          <text
            key={`${t.x}-${i}`}
            class="lc__label"
            x={sx(t.x)}
            y={height - 8}
            text-anchor={i === 0 && p.xTicks.length > 1 ? 'start' : i === p.xTicks.length - 1 && p.xTicks.length > 1 ? 'end' : 'middle'}
          >
            {t.label}
          </text>
        ))}
        {(p.dots ?? []).map((d, i) => (
          <circle key={i} class="lc__dot-faded" cx={sx(d.x)} cy={sy(d.y)} r={3} />
        ))}
        {accent ? <line class="lc__hair" x1={sx(accent.x)} x2={sx(accent.x)} y1={PAD.top} y2={PAD.top + innerH} /> : null}
        {segments.map((seg, i) =>
          seg.length > 1 ? <path key={i} class="lc__line" d={smoothPath(seg)} pathLength={1} /> : null,
        )}
        {showDots
          ? real.map((q) => (q.x === p.accentX ? null : <circle key={q.x} class="lc__dot" cx={sx(q.x)} cy={sy(q.y)} r={2.6} />))
          : null}
        {segments.map((seg, i) => (seg.length === 1 && seg[0].x !== (accent ? sx(accent.x) : NaN) ? <circle key={`s${i}`} class="lc__dot lc__dot--solo" cx={seg[0].x} cy={seg[0].y} r={4} /> : null))}
        {hover !== null && active && active !== accent ? (
          <circle class="lc__dot lc__dot--hover" cx={sx(active.x)} cy={sy(active.y)} r={4.5} />
        ) : null}
        {accent ? <circle class="lc__accent" cx={sx(accent.x)} cy={sy(accent.y)} r={5.5} /> : null}
      </svg>
      <table class="visually-hidden">
        <caption>{p.caption}</caption>
        <thead>
          <tr><th scope="col">Day</th><th scope="col">{p.valueHeader}</th></tr>
        </thead>
        <tbody>
          {p.points.map((q) => (
            <tr key={q.x}><th scope="row">{q.label}</th><td>{q.y === null ? 'No entry' : fmt(q.y)}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
