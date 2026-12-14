import type { TargetedKeyboardEvent } from 'preact';
import './ui.css';

export interface SegmentedOption<T extends string> { value: T; label: string }
export interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T | null;
  onChange: (v: T) => void;
  label: string;
  class?: string;
}

/** Radio group drawn as one track. Arrow keys move the selection. */
export function Segmented<T extends string>({ options, value, onChange, label, class: cls }: SegmentedProps<T>) {
  const onKey = (e: TargetedKeyboardEvent<HTMLButtonElement>, i: number) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = options[(i + step + options.length) % options.length];
    onChange(next.value);
    const sibs = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    sibs?.[(i + step + options.length) % options.length]?.focus();
  };
  return (
    <div class={`seg${cls ? ` ${cls}` : ''}`} role="radiogroup" aria-label={label}>
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          tabIndex={o.value === value || (value === null && i === 0) ? 0 : -1}
          class={`seg__item${o.value === value ? ' seg__item--on' : ''}`}
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => onKey(e, i)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
