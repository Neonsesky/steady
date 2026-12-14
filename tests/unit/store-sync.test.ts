import { describe, expect, it, vi, afterEach } from 'vitest';
import { createStore, type StoreOptions } from 'src/data/store';

let n = 0;
let clock = Date.UTC(2026, 2, 1);
const tick = () => new Date((clock += 1000)).toISOString();
const URL = 'https://script.google.com/macros/s/abc/exec';

type Handler = (b: Record<string, unknown>) => unknown;
function server(handler: Handler) {
  const calls: Record<string, unknown>[] = [];
  const f = (async (_u: string, init: RequestInit) => {
    const b = JSON.parse(init.body as string);
    calls.push(b);
    return new Response(JSON.stringify(handler(b)));
  }) as unknown as typeof fetch;
  return { f, calls };
}
const okAll: Handler = (b) => (b.action === 'push' ? { ok: true, applied: (b.ops as unknown[]).length, rejected: 0, server_time: 'S1' } : { ok: true, server_time: 'S2' });

async function connected(f: typeof fetch, over: StoreOptions = {}) {
  const s = createStore({ dbName: `s-${++n}-${Math.random()}`, today: () => '2026-03-06', autoSync: false, now: tick, fetch: f, ...over });
  await s.init();
  await s.updateSettings({ startDate: '2026-03-02', syncUrl: URL, syncKey: 'K' });
  return s;
}
afterEach(() => vi.useRealTimers());

describe('store: sync', () => {
  it('syncNow pushes the outbox, drains it, pulls and stores server_time as lastSyncAt', async () => {
    const { f, calls } = server(okAll);
    const s = await connected(f);
    await s.logHabit('2026-03-03', 'water', 2600);
    expect(s.pending.value).toBeGreaterThan(0);
    expect(await s.syncNow()).toBe('idle');
    expect(calls.map((c) => c.action)).toEqual(['push', 'pull']);
    const ops = calls[0].ops as { kind: string }[];
    expect(ops.map((o) => o.kind).sort()).toEqual(['log', 'setting']);
    expect(s.pending.value).toBe(0);
    expect(s.settings.value.lastSyncAt).toBe('S2');
    expect(calls[1].since).toBeNull();
    await s.syncNow();
    expect(calls[calls.length - 1].since).toBe('S2');
  });
  it('merges pulled rows by updated_at and keeps newer local ones', async () => {
    const { f } = server((b) => b.action === 'push' ? { ok: true, server_time: 'x' } : {
      ok: true, server_time: 'S',
      logs: [
        { id: '2026-03-03:steps', date: '2026-03-03', habitId: 'steps', value: 9000, level: 'min', note: '', updated_at: '2020-01-01T00:00:00.000Z', deleted: false },
        { id: '2026-03-04:steps', date: '2026-03-04', habitId: 'steps', value: 11000, level: 'full', note: '', updated_at: '2099-01-01T00:00:00.000Z', deleted: false },
      ],
      settings: { name: 'From Sheet', trainingDays: '[2,4]', syncKey: 'hacked' },
    });
    const s = await connected(f);
    await s.logHabit('2026-03-03', 'steps', 12000);
    await s.syncNow();
    expect(s.logs.value.find((l) => l.date === '2026-03-03')?.value).toBe(12000);
    expect(s.logs.value.find((l) => l.date === '2026-03-04')?.value).toBe(11000);
    expect(s.settings.value).toMatchObject({ name: 'From Sheet', trainingDays: [2, 4], syncKey: 'K' });
  });
  it('a pulled log does not overwrite a row with an unsent local edit', async () => {
    let first = true;
    const { f } = server((b) => {
      if (b.action === 'push') return { ok: true, server_time: 'x' };
      if (first) { first = false; return { ok: true, server_time: 'S', logs: [{ id: '2026-03-03:steps', date: '2026-03-03', habitId: 'steps', value: 1, level: 'none', note: '', updated_at: '2099-01-01T00:00:00.000Z', deleted: false }] }; }
      return { ok: true, server_time: 'S' };
    });
    const s = await connected(f);
    await s.syncNow();
    await s.logHabit('2026-03-03', 'steps', 12000);
    expect(s.logs.value[0].value).toBe(12000);
  });
  it('pulled letters replace the bundled fallback', async () => {
    const fb = [{ id: 'fb', unlock_day: 1, kind: 'milestone' as const, title: 'Fallback', body: 'x' }];
    const { f } = server((b) => (b.action === 'push' ? { ok: true } : { ok: true, server_time: 'S', letters: [{ id: 'L1', unlock_day: 7, kind: 'milestone', title: 'From Nirsh', body: 'y' }] }));
    const s = await connected(f, { fallbackLetters: fb });
    expect(s.letters.value[0].id).toBe('fb');
    await s.syncNow();
    expect(s.letters.value.map((l) => l.id)).toEqual(['L1']);
  });
  it('offline: state offline, queue kept, retried on the backoff timer', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    let up = false;
    const calls: string[] = [];
    const f = (async (_u: string, init: RequestInit) => {
      const b = JSON.parse(init.body as string);
      calls.push(b.action);
      if (!up) throw new TypeError('Failed to fetch');
      return new Response(JSON.stringify(okAll(b)));
    }) as unknown as typeof fetch;
    const s = await connected(f, { autoSync: true });
    await s.logHabit('2026-03-03', 'water', 2600);
    await vi.advanceTimersByTimeAsync(1600);
    expect(s.syncState.value).toBe('offline');
    expect(s.pending.value).toBeGreaterThan(0);
    up = true;
    await vi.advanceTimersByTimeAsync(2100);
    for (let i = 0; i < 50 && s.syncState.value !== 'idle'; i++) await new Promise((r) => setImmediate(r)); // let IndexedDB settle
    expect(s.syncState.value).toBe('idle');
    expect(s.pending.value).toBe(0);
  });
  it('unauthorized: surfaces the state, keeps the queue, stops retrying', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    const { f, calls } = server(() => ({ ok: false, error: 'unauthorized', message: 'Wrong passphrase' }));
    const s = await connected(f, { autoSync: true });
    await s.logHabit('2026-03-03', 'water', 2600);
    await vi.advanceTimersByTimeAsync(1600);
    expect(s.syncState.value).toBe('unauthorized');
    expect(s.syncMessage.value).toBe('Wrong passphrase');
    const sent = calls.length;
    await vi.advanceTimersByTimeAsync(120000);
    expect(calls.length).toBe(sent);
    expect(s.pending.value).toBeGreaterThan(0);
  });
  it('writes debounce: three quick logs make one push', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    const { f, calls } = server(okAll);
    const s = await connected(f, { autoSync: true });
    await vi.advanceTimersByTimeAsync(1600);
    calls.length = 0;
    await s.logHabit('2026-03-03', 'water', 2600);
    await s.logHabit('2026-03-03', 'steps', 8000);
    await s.logHabit('2026-03-03', 'read', 12);
    await vi.advanceTimersByTimeAsync(1600);
    expect(calls.filter((c) => c.action === 'push')).toHaveLength(1);
    expect((calls.find((c) => c.action === 'push')!.ops as unknown[]).length).toBe(3);
  });
  it('concurrent syncNow calls share one cycle', async () => {
    const { f, calls } = server(okAll);
    const s = await connected(f);
    await Promise.all([s.syncNow(), s.syncNow(), s.syncNow()]);
    expect(calls.filter((c) => c.action === 'pull')).toHaveLength(1);
  });
  it('no connection configured: syncNow is a quiet no-op', async () => {
    const { f, calls } = server(okAll);
    const s = createStore({ dbName: `s-${++n}`, autoSync: false, now: tick, fetch: f });
    await s.init();
    expect(await s.syncNow()).toBe('off');
    expect(calls).toHaveLength(0);
  });
  it('a restart with a non-empty outbox still syncs it', async () => {
    const name = `restart-${Math.random()}`;
    const down = (async () => { throw new TypeError('offline'); }) as unknown as typeof fetch;
    const a = await connected(down, { dbName: name });
    await a.logHabit('2026-03-03', 'water', 2600);
    await a.syncNow();
    const { f, calls } = server(okAll);
    const b = createStore({ dbName: name, autoSync: false, now: tick, fetch: f });
    await b.init();
    expect(await b.syncNow()).toBe('idle');
    expect((calls[0].ops as { kind: string }[]).some((o) => o.kind === 'log')).toBe(true);
  });
});
