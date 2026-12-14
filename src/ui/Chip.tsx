import type { ComponentChildren, ButtonHTMLAttributes } from 'preact';
import './ui.css';

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'size'> {
  selected?: boolean;
  /** Plain action chip (adds a value) rather than a toggle. */
  action?: boolean;
  children?: ComponentChildren;
}

export function Chip({ selected, action, children, class: cls, type = 'button', ...rest }: ChipProps) {
  return (
    <button
      {...rest}
      type={type as 'button'}
      class={`chip${selected ? ' chip--on' : ''}${cls ? ` ${cls}` : ''}`}
      aria-pressed={action ? undefined : !!selected}
    >
      {children}
    </button>
  );
}

export interface ChipOption<T extends string | number> { value: T; label: string }

/** A row of chips. Single choice reads as a radio group, multi as toggle buttons. */
export function ChipGroup<T extends string | number>({ options, value, onChange, label, multi, class: cls }: {
  options: ChipOption<T>[];
  value: T | T[] | null;
  onChange: (v: T) => void;
  label: string;
  multi?: boolean;
  class?: string;
}) {
  const isOn = (v: T) => (Array.isArray(value) ? value.includes(v) : value === v);
  return (
    <div class={`chips${cls ? ` ${cls}` : ''}`} role={multi ? 'group' : 'radiogroup'} aria-label={label}>
      {options.map((o) => (
        <Chip
          key={String(o.value)}
          selected={isOn(o.value)}
          action={!multi}
          role={multi ? undefined : 'radio'}
          aria-checked={multi ? undefined : isOn(o.value)}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </Chip>
      ))}
    </div>
  );
}
