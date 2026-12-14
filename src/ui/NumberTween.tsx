import { useEffect, useRef, useState } from 'preact/hooks';
import { reducedMotion } from './haptics';

export interface NumberTweenProps {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  class?: string;
}

/** Eases from the shown number to the new one with the house curve (approximated as ease-out expo). Instant under reduced motion. */
export function NumberTween({ value, format, duration = 600, class: cls }: NumberTweenProps) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  const raf = useRef(0);
  useEffect(() => {
    if (reducedMotion() || from.current === value) {
      from.current = value;
      setShown(value);
      return;
    }
    const a = from.current;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const e = t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
      const v = a + (value - a) * e;
      from.current = v;
      setShown(v);
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [value, duration]);
  const n = Math.round(shown);
  return <span class={`num${cls ? ` ${cls}` : ''}`}>{format ? format(n) : n}</span>;
}
