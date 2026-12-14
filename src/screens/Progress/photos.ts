import { createStore, del, get, keys, set } from 'idb-keyval';
import type { Photo } from 'src/core/types';

/**
 * Progress photos live ONLY on this device, in their own IndexedDB database.
 * They are never written to the main store, the outbox or the sync payload.
 */
const db = () => createStore('steady-photos', 'photos');
let handle: ReturnType<typeof createStore> | null = null;
const h = () => (handle ??= db());

export type Pose = Photo['pose'];

export async function listPhotos(): Promise<Photo[]> {
  const ks = await keys(h());
  const all = await Promise.all(ks.map((k) => get<Photo>(k, h())));
  return all.filter((p): p is Photo => !!p).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

export async function addPhoto(file: Blob, date: string, pose: Pose): Promise<Photo> {
  const p: Photo = { id: `ph-${date}-${pose}-${Date.now().toString(36)}`, date, pose, blob: file };
  await set(p.id, p, h());
  return p;
}

export async function removePhoto(id: string): Promise<void> {
  await del(id, h());
}
