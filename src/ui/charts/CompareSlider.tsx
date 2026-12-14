import { useState } from 'preact/hooks';
import './charts.css';

export interface CompareSliderProps {
  before: { src: string; label: string };
  after: { src: string; label: string };
  /** Accessible name for the slider. */
  label: string;
}

/** Before/after reveal. A real range input sits on top, so touch, mouse and keyboard all work. */
export function CompareSlider({ before, after, label }: CompareSliderProps) {
  const [pos, setPos] = useState(50);
  return (
    <div class="cs" style={{ '--pos': `${pos}%` }}>
      <img class="cs__img" src={before.src} alt={`${before.label} photo`} draggable={false} />
      <img class="cs__img cs__img--after" src={after.src} alt={`${after.label} photo`} draggable={false} />
      <span class="cs__tag cs__tag--l">{before.label}</span>
      <span class="cs__tag cs__tag--r">{after.label}</span>
      <span class="cs__bar" aria-hidden="true"><span class="cs__knob"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7 4 12l5 5M15 7l5 5-5 5" /></svg></span></span>
      <input
        class="cs__range"
        type="range"
        min={0}
        max={100}
        step={1}
        value={pos}
        aria-label={label}
        aria-valuetext={`${pos}% ${before.label}`}
        onInput={(e) => setPos(Number((e.currentTarget as HTMLInputElement).value))}
      />
    </div>
  );
}
