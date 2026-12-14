/** Haptics: a short tick on a log, a double pulse on a steady day. Silent where unsupported. */
const buzz = (p: number | number[]) => {
  try { navigator.vibrate?.(p); } catch { /* ignore */ }
};
export const haptic = {
  tick: () => buzz(10),
  steady: () => buzz([12, 40, 12]),
};

export const reducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
