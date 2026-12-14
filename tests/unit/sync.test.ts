import { describe, expect, it, vi } from 'vitest';
import { memoryDB } from 'src/data/db';
import { Outbox } from 'src/data/outbox';
import { BATCH, backoffDelay, decodeSetting, encodeSetting, incomingWins, mergeRows, mergeSettings, rpc, runSync } from 'src/data/sync';
import { DEFAULT_SETTINGS } from 'src/core/defaults';
import { log } from './helpers';

type Handler = (body: Record<string, unknown>) => unknown;
function mockFetch(handler: Handler) {
  const calls: { url: string; init: RequestInit; body: Record<string, unknown> }[] = [];
  const f = vi.fn(async (url: string, init: RequestInit) => {
    const body = JSON.parse(init.body as string);
    calls.push({ url, init, body });
    const out = handler(body);
    if (out instanceof Response) return out;
    return new Response(JSON.stringify(out), { status: 200 });
  });
  return { f: f as unknown as typeof fetch, calls };
}
const conn = (f: typeof fetch) => ({ url: 'https://script.google.com/macros/s/x/exec', key: 'K', fetch: f });

describe('rpc', () => {
  it('POSTs text/plain with key + action in the JSON body (no preflight)', async () => {
    const { f, calls } = mockFetch(() => ({ ok: true, server_time: 't', version: '1' }));
    const r = await rpc(conn(f), 'ping');
    expect(r.ok).toBe(true);
    expect((calls[0].init.headers as Record<string, string>)['Content-Type']).toBe('text/plain;charset=utf-8');
    expect(calls[0].init.method).toBe('POST');
    expect(calls[0].body).toEqual({ key: 'K', action: 'ping' });
  });
  it('maps unauthorized and locked envelopes to their own kinds', async () => {
    expect(await rpc(conn(mockFetch(() => ({ ok: false, error: 'unauthorized', message: 'Wrong passphrase' })).f), 'pull')).toMatchObject({ ok: false, kind: 'unauthorized', message: 'Wrong passphrase' });
    expect(await rpc(conn(mockFetch(() => ({ ok: false, error: 'locked' })).f), 'push')).toMatchObject({ ok: false, kind: 'locked' });
    expect(await rpc(conn(mockFetch(() => ({ ok: false, error: 'bad_request', message: 'nope' })).f), 'push')).toMatchObject({ ok: false, kind: 'error', code: 'bad_request' });
  });
  it('network failure → offline, HTTP error and junk body → error', async () => {
    const boom = (async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch;
    expect(await rpc(conn(boom), 'ping')).toMatchObject({ ok: false, kind: 'offline' });
    expect(await rpc(conn(mockFetch(() => new Response('x', { status: 500 })).f), 'ping')).toMatchObject({ ok: false, kind: 'error', message: 'HTTP 500' });
    expect(await rpc(conn(mockFetch(() => new Response('<html>', { status: 200 })).f), 'ping')).toMatchObject({ ok: false, kind: 'error' });
  });
  it('times out a hanging request as offline', async () => {
    const hang = ((_u: string, init: RequestInit) => new Promise((_res, rej) => init.signal!.addEventListener('abort', () => rej(new Error('aborted'))))) as unknown as typeof fetch;
    expect(await rpc({ ...conn(hang), timeoutMs: 20 }, 'ping')).toMatchObject({ ok: false, kind: 'offline' });
  });
});

describe('runSync', () => {
  async function box(count: number) {
    const ob = new Outbox(memoryDB());
    await ob.add(Array.from({ length: count }, (_, i) => ({ kind: 'log' as const, row: log(`2026-03-${String((i % 28) + 1).padStart(2, '0')}`, `h${Math.floor(i / 28)}`, 'full') })));
    return ob;
  }
  it('pushes in batches of 100, then pulls since lastSyncAt', async () => {
    const ob = await box(250);
    const { f, calls } = mockFetch((b) => (b.action === 'push' ? { ok: true, applied: (b.ops as unknown[]).length, rejected: 0, server_time: 't' } : { ok: true, server_time: 'T2', logs: [] }));
    const out = await runSync(conn(f), ob, 'T1');
    expect(BATCH).toBe(100);
    expect(calls.map((c) => c.body.action)).toEqual(['push', 'push', 'push', 'pull']);
    expect((calls[0].body.ops as unknown[]).length).toBe(100);
    expect((calls[2].body.ops as unknown[]).length).toBe(50);
    expect(calls[3].body.since).toBe('T1');
    expect(out).toMatchObject({ state: 'idle', pushed: 250 });
    expect(ob.size).toBe(0);
  });
  it('an empty outbox still pulls', async () => {
    const { f, calls } = mockFetch(() => ({ ok: true, server_time: 'T' }));
    const out = await runSync(conn(f), await box(0), null);
    expect(calls.map((c) => c.body.action)).toEqual(['pull']);
    expect(out.pulled?.server_time).toBe('T');
  });
  it('a failed push keeps the unsent ops and does not pull', async () => {
    const ob = await box(5);
    const { f, calls } = mockFetch(() => ({ ok: false, error: 'unauthorized' }));
    const out = await runSync(conn(f), ob, null);
    expect(out.state).toBe('unauthorized');
    expect(ob.size).toBe(5);
    expect(calls).toHaveLength(1);
  });
  it('offline mid-way keeps what is left', async () => {
    const ob = await box(150);
    let n = 0;
    const f = (async () => { if (++n === 2) throw new TypeError('offline'); return new Response(JSON.stringify({ ok: true, server_time: 't' })); }) as unknown as typeof fetch;
    const out = await runSync(conn(f), ob, null);
    expect(out).toMatchObject({ state: 'offline', pushed: 100 });
    expect(ob.size).toBe(50);
  });
});

describe('backoff', () => {
  it('2s, 4s, 8s … capped at 60s', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 20].map(backoffDelay)).toEqual([2000, 4000, 8000, 16000, 32000, 60000, 60000, 60000]);
    expect(backoffDelay(0)).toBe(2000);
  });
});

describe('merge', () => {
  const row = (id: string, at: string, v = 0) => ({ id, updated_at: at, v });
  it('last-write-wins by updated_at; equal → incoming', () => {
    expect(incomingWins({ updated_at: 'b' }, { updated_at: 'a' })).toBe(false);
    expect(incomingWins({ updated_at: 'b' }, { updated_at: 'b' })).toBe(true);
    expect(incomingWins(undefined, { updated_at: 'a' })).toBe(true);
    const out = mergeRows([row('x', '2026-02', 1), row('y', '2026-05', 1)], [row('x', '2026-03', 2), row('y', '2026-04', 2), row('z', '2026-01', 3)], (r) => r.id);
    expect(Object.fromEntries(out.map((r) => [r.id, r.v]))).toEqual({ x: 2, y: 1, z: 3 });
  });
  it('rows with an unsent local edit are never overwritten', () => {
    const out = mergeRows([row('x', '2026-01', 1)], [row('x', '2026-09', 2)], (r) => r.id, (k) => k === 'x');
    expect(out[0].v).toBe(1);
  });
  it('no incoming rows returns the same array', () => {
    const l = [row('x', 'a')];
    expect(mergeRows(l, undefined, (r) => r.id)).toBe(l);
    expect(mergeRows(l, [], (r) => r.id)).toBe(l);
  });
});

describe('settings encoding', () => {
  it('encodes strings raw, structures as JSON, null as empty', () => {
    expect(encodeSetting('Shady')).toBe('Shady');
    expect(encodeSetting([1, 3, 5])).toBe('[1,3,5]');
    expect(encodeSetting(true)).toBe('true');
    expect(encodeSetting(null)).toBe('');
    expect(encodeSetting({ 2: 'f1' })).toBe('{"2":"f1"}');
  });
  it('decodes by the type of the default', () => {
    expect(decodeSetting('trainingDays', '[2,4]')).toEqual([2, 4]);
    expect(decodeSetting('weekStartsOn', '0')).toBe(0);
    expect(decodeSetting('onboarded', 'true')).toBe(true);
    expect(decodeSetting('name', '[1]')).toBe('[1]');
    expect(decodeSetting('startDate', '')).toBeNull();
    expect(decodeSetting('startDate', '2026-03-02')).toBe('2026-03-02');
    expect(decodeSetting('trainingDays', 'not json')).toEqual(DEFAULT_SETTINGS.trainingDays);
  });
  it('mergeSettings applies only synced keys, never the connection', () => {
    const local = { ...DEFAULT_SETTINGS, syncUrl: 'u', syncKey: 'k' };
    const out = mergeSettings(local, { name: 'Shady', trainingDays: '[2]', syncKey: 'evil', syncUrl: 'x', bogus: '1' });
    expect(out).toMatchObject({ name: 'Shady', trainingDays: [2], syncKey: 'k', syncUrl: 'u' });
    expect(mergeSettings(local, undefined)).toBe(local);
  });
});
