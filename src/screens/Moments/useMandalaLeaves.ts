import { useMemo } from 'preact/hooks';
import { useSpecimens } from 'src/screens/Journey/useSpecimens';
import type { Store } from 'src/data/store';

/** One species id per day 1..75, the first thing collected that day (what the herbarium cell shows). */
export function useMandalaLeaves(store: Store): { leaves: (string | null)[]; pressed: number } {
  const book = useSpecimens(store);
  return useMemo(() => {
    const leaves = Array.from({ length: 75 }, (_, d) => book.collection.byDay.get(d + 1)?.[0]?.id ?? null);
    return { leaves, pressed: leaves.filter(Boolean).length };
  }, [book]);
}
