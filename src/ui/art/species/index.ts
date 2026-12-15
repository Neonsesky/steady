import { foliage, type Draw } from './foliage';
import { blooms } from './blooms';
import { rares, oursDraw } from './rares';
import type { Layer } from './kit';

/** Drawing for a species id. Jokes reuse the special-tier variants. */
export const DRAWINGS: Record<string, Draw> = { ...foliage, ...blooms, ...rares };

export function layersFor(id: string): Layer[] {
  return (DRAWINGS[id] ?? oursDraw(id))();
}
export type { Layer };
