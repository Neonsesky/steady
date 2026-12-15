import { useMemo } from 'preact/hooks';
import { specimens as bundled, ours as bundledOurs } from 'src/content/specimens';
import { buildCatalog, collectSpecimens, oursSlots, type Collection, type Specimen } from 'src/core/specimens';
import type { Store } from 'src/data/store';

export interface SpecimenBook {
  catalog: Specimen[];
  byId: Map<string, Specimen>;
  collection: Collection;
  startDate: string;
}

/** The catalog (bundled copy + Sheet overrides) and what has been collected so far. */
export function useSpecimens(store: Store): SpecimenBook {
  const rows = store.specimenRows.value;
  const progress = store.progress.value;
  const start = store.settings.value.startDate ?? progress.days[0]?.date ?? '2026-01-01';
  const catalog = useMemo(() => buildCatalog([...bundled, ...bundledOurs], rows), [rows]);
  const byId = useMemo(() => new Map(catalog.map((c) => [c.id, c])), [catalog]);
  const collection = useMemo(() => collectSpecimens(progress.days, start, oursSlots(catalog)), [progress, start, catalog]);
  return { catalog, byId, collection, startDate: start };
}
