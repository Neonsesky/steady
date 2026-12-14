import { Icon } from './icons';
import './ui.css';

export interface StepperProps {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  format?: (v: number) => string;
  /** Accessible name for the whole control, e.g. "Water". */
  label: string;
  class?: string;
}

export function Stepper({ value, onChange, step = 1, min = 0, max = Infinity, format, label, class: cls }: StepperProps) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  return (
    <div class={`stepper${cls ? ` ${cls}` : ''}`} role="group" aria-label={label}>
      <button type="button" class="stepper__btn" aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => set(value - step)}>
        <svg class="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
      </button>
      <output class="stepper__value num" aria-live="polite">{format ? format(value) : value}</output>
      <button type="button" class="stepper__btn" aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => set(value + step)}>
        <Icon name="plus" size={20} />
      </button>
    </div>
  );
}
