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
