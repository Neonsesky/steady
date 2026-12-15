import { DEFAULT_SETTINGS, SYNCED_SETTINGS } from 'src/core/defaults';
import type { BodyEntry, Day, Habit, HabitLog, JournalEntry, Letter, Note, Settings, Workout } from 'src/core/types';
import type { Outbox, OutboxEntry } from './outbox';

export type SyncState = 'idle' | 'syncing' | 'offline' | 'error' | 'unauthorized' | 'locked' | 'off';
export type FailKind = 'offline' | 'unauthorized' | 'locked' | 'error';
export type ApiResult<T> = { ok: true; data: T } | { ok: false; kind: FailKind; message: string; code?: string };

export const TIMEOUT_MS = 15000;
export const BATCH = 100;

export interface Conn { url: string; key: string; fetch?: typeof fetch; timeoutMs?: number }

/** POST text/plain (a "simple request": Apps Script answers it without a CORS preflight). Always HTTP 200 with {ok,…}. */
export async function rpc<T = Record<string, unknown>>(conn: Conn, action: string, payload: Record<string, unknown> = {}): Promise<ApiResult<T>> {
  const f = conn.fetch ?? globalThis.fetch.bind(globalThis);
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), conn.timeoutMs ?? TIMEOUT_MS);
  try {
    const res = await f(conn.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ key: conn.key, action, ...payload }),
      signal: ctl.signal,
      redirect: 'follow',
    });
    if (!res.ok) return { ok: false, kind: 'error', message: `HTTP ${res.status}` };
    let json: { ok?: boolean; error?: string; message?: string } & Record<string, unknown>;
    try { json = await res.json(); } catch { return { ok: false, kind: 'error', message: 'Bad response from server' }; }
    if (json.ok) return { ok: true, data: json as T };
    const message = json.message ?? json.error ?? 'Server error';
    if (json.error === 'unauthorized') return { ok: false, kind: 'unauthorized', message, code: json.error };
    if (json.error === 'locked') return { ok: false, kind: 'locked', message, code: json.error };
    return { ok: false, kind: 'error', message, code: json.error };
  } catch (e) {
    return { ok: false, kind: 'offline', message: e instanceof Error ? e.message : 'offline' };
  } finally {
    clearTimeout(timer);
  }
}

export interface PullData {
  server_time: string;
  habits?: Habit[]; logs?: HabitLog[]; days?: Day[]; workouts?: Workout[]; body?: BodyEntry[];
  journal?: JournalEntry[]; notes?: Note[]; letters?: Letter[];
  /** Sheet overrides for the specimen copy (id, day, name, latin, description). */
  specimens?: { id: string; day?: number | string; name?: string; latin?: string; description?: string }[];
  settings?: Record<string, string>;
}

export interface SyncOutcome { state: SyncState; message?: string; pulled?: PullData; pushed: number }

/** One cycle: push the outbox in batches of 100 → pull since `since`. The caller merges `pulled`. */
export async function runSync(conn: Conn, outbox: Outbox, since: string | null): Promise<SyncOutcome> {
  let pushed = 0;
  for (;;) {
    const batch: OutboxEntry[] = outbox.all().slice(0, BATCH);
    if (batch.length === 0) break;
    const r = await rpc(conn, 'push', { ops: batch.map((e) => e.op) });
    if (!r.ok) return { state: r.kind, message: r.message, pushed };
    await outbox.ack(batch);
    pushed += batch.length;
  }
  const pull = await rpc<PullData>(conn, 'pull', { since });
  if (!pull.ok) return { state: pull.kind, message: pull.message, pushed };
  return { state: 'idle', pulled: pull.data, pushed };
}

/** Retry delay after n consecutive failures: 2s, 4s, 8s … capped at 60s. */
export function backoffDelay(failures: number): number {
  return Math.min(60000, 2000 * 2 ** Math.max(0, failures - 1));
}

/** Last-write-wins by updated_at; equal → incoming wins. */
export function incomingWins(local: { updated_at: string } | undefined, incoming: { updated_at: string }): boolean {
  return !local || incoming.updated_at >= local.updated_at;
}

export function mergeRows<T extends { updated_at: string }>(local: T[], incoming: T[] | undefined, keyOf: (r: T) => string, pending: (key: string) => boolean = () => false): T[] {
  if (!incoming?.length) return local;
  const map = new Map(local.map((r) => [keyOf(r), r]));
  for (const row of incoming) {
    const k = keyOf(row);
    if (pending(k)) continue; // an unsent local edit is newer than anything the server knows
    if (incomingWins(map.get(k), row)) map.set(k, row);
  }
  return [...map.values()];
}

/** Settings travel as strings. Arrays/objects are JSON; null is ''. */
export function encodeSetting(value: unknown): string {
  if (value === null || value === undefined) return '';
  return typeof value === 'string' ? value : JSON.stringify(value);
}

export function decodeSetting<K extends keyof Settings>(key: K, raw: string): Settings[K] {
  const proto = DEFAULT_SETTINGS[key];
  if (key === 'startDate') return (raw === '' || raw === 'null' ? null : raw) as Settings[K];
  if (typeof proto === 'string') return raw as Settings[K];
  try { return JSON.parse(raw) as Settings[K]; } catch { return proto; }
}

export function mergeSettings(local: Settings, incoming: Record<string, string> | undefined): Settings {
  if (!incoming) return local;
  const next: Settings = { ...local };
  for (const k of SYNCED_SETTINGS) {
    if (k in incoming) (next as unknown as Record<string, unknown>)[k] = decodeSetting(k, incoming[k]);
  }
  return next;
}
