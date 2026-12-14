import './charts.css';

export interface RankedItem {
  id: string;
  name: string;
  /** 0..100 */
  pct: number;
  /** Secondary text, e.g. "27 of 31 days". */
  detail?: string;
}

/** Horizontal ranked bars. HTML rows, so names wrap, nothing truncates and the list is its own accessible data. */
export function RankedBars({ items, label }: { items: RankedItem[]; label: string }) {
  return (
    <ul class="rb" aria-label={label}>
      {items.map((it, i) => {
        const pct = Math.max(0, Math.min(100, Math.round(it.pct)));
        return (
          <li class="rb__row" key={it.id}>
            <div class="rb__head">
              <span class="rb__name">{it.name}</span>
              <span class="rb__pct num">{pct}%</span>
            </div>
            <div class="rb__track" role="presentation">
              <span class={`rb__fill${i === 0 ? ' rb__fill--lead' : ''}`} style={{ '--w': pct / 100, '--i': i } as Record<string, number>} />
            </div>
            {it.detail ? <div class="rb__detail">{it.detail}</div> : null}
          </li>
        );
      })}
    </ul>
  );
}
