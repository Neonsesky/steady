import { useEffect, useRef, useState } from 'preact/hooks';

/** Measured content width of an element. Charts draw in real pixels so type never scales. */
export function useWidth<T extends HTMLElement>(fallback = 320) {
  const ref = useRef<T>(null);
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const next = Math.floor(el.getBoundingClientRect().width);
      if (next > 0) setW((cur) => (cur === next ? cur : next));
    };
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}
