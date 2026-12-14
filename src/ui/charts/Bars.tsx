import { useWidth } from './useWidth';
import './charts.css';

export interface BarItem { label: string; value: number | null; /** a11y text, e.g. "Mon, 80%" */ title: string; accent?: boolean }

export interface BarsProps {
  items: BarItem[];
  max?: number;
  height?: number;
  label: string;
  format?: (n: number) => string;
}

/** Vertical bars on a quiet baseline. null = no data (a faint stub); 0 = a visible hairline, never nothing. */
export function Bars({ items, max = 100, height = 96, label, format = (n) => String(n) }: BarsProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const n = Math.max(1, items.length);
  const labelH = 22;
  const innerH = height - labelH;
  const slot = width / n;
  const barW = Math.max(6, Math.min(28, slot * 0.46));
  return (
    <figure class="bars" ref={ref}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
        <line class="lc__grid" x1={0} x2={width} y1={innerH} y2={innerH} />
        {items.map((it, i) => {
          const cx = slot * i + slot / 2;
          const v = it.value === null ? 0 : Math.max(0, Math.min(max, it.value));
          const h = it.value === null ? 3 : Math.max(2, (v / max) * (innerH - 4));
          return (
            <g key={i}>
              <rect
                class={`bars__bar${it.accent ? ' bars__bar--accent' : ''}${it.value === null ? ' bars__bar--none' : ''}`}
                x={cx - barW / 2}
                y={innerH - h}
                width={barW}
                height={h}
                rx={Math.min(4, barW / 2)}
              />
              <text class="lc__label" x={cx} y={height - 6} text-anchor="middle">{it.label}</text>
            </g>
          );
        })}
      </svg>
      <table class="visually-hidden">
        <caption>{label}</caption>
        <thead><tr><th scope="col">Day</th><th scope="col">Completion</th></tr></thead>
        <tbody>
          {items.map((it, i) => (
            <tr key={i}><th scope="row">{it.title}</th><td>{it.value === null ? 'No data' : format(it.value)}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
