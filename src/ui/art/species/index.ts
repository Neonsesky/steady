import { foliage, type Draw } from './foliage';
import { blooms } from './blooms';
import { rares, oursDraw } from './rares';
import { refs } from './refs';
import type { Layer } from './kit';

/** Drawing for a species id. Just-ours leaves are in refs; any other unknown id gets a foil variant. */
export const DRAWINGS: Record<string, Draw> = { ...foliage, ...blooms, ...rares, ...refs };

export function layersFor(id: string): Layer[] {
  return (DRAWINGS[id] ?? oursDraw(id))();
}
export type { Layer };
