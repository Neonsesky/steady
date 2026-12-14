import { createStore, del, get, keys, set } from 'idb-keyval';

/** Tiny async KV used by the store. One IndexedDB database, one object store. */
export interface DB {
  get<T>(key: string): Promise<T | undefined>;
  set(key: string, value: unknown): Promise<void>;
  del(key: string): Promise<void>;
  keys(): Promise<string[]>;
}

export function openDB(name = 'steady'): DB {
  const st = createStore(name, 'kv');
  return {
    get: <T,>(k: string) => get<T>(k, st),
    set: (k, v) => set(k, v, st),
    del: (k) => del(k, st),
    keys: async () => (await keys(st)).map(String),
  };
}

/** In-memory stand-in (demo mode, tests): same contract, nothing persisted. */
export function memoryDB(): DB {
  const m = new Map<string, unknown>();
  return {
    get: async <T,>(k: string) => m.get(k) as T | undefined,
    set: async (k, v) => { m.set(k, v); },
    del: async (k) => { m.delete(k); },
    keys: async () => [...m.keys()],
  };
}
