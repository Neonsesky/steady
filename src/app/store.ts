import { createAppStore } from 'src/data/store';
import { letters as bundledLetters } from 'src/content/letters';

/** One store for the whole app. `?demo=1[&day=N]` gives the in-memory demo profile. */
export const store = createAppStore();

/** Loads data, falls back to the bundled letters when the Sheet has none, and starts background sync. */
export async function startStore(): Promise<() => void> {
  await store.init();
  if (store.letters.value.length === 0) store.letters.value = bundledLetters;
  return store.startAutoSync();
}
