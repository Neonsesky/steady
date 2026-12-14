import { describe, expect, it } from 'vitest';
import { isScriptUrl, testConnection } from 'src/data/connect';

const URL_OK = 'https://script.google.com/macros/s/AKfy/exec';
const resp = (o: unknown) => (async () => new Response(JSON.stringify(o))) as unknown as typeof fetch;

describe('connect', () => {
  it('only accepts Apps Script https URLs', () => {
    expect(isScriptUrl(URL_OK)).toBe(true);
    expect(isScriptUrl(' https://script.google.com/a/macros/x.com/s/1/exec ')).toBe(true);
    expect(isScriptUrl('http://script.google.com/macros/s/1/exec')).toBe(false);
    expect(isScriptUrl('https://evil.example.com/exec')).toBe(false);
    expect(isScriptUrl('https://script.google.com.evil.com/exec')).toBe(false);
    expect(isScriptUrl('nonsense')).toBe(false);
  });
  it('ping success returns server time and version', async () => {
    expect(await testConnection(URL_OK, 'pass', resp({ ok: true, server_time: 'T', version: '1.2' }))).toEqual({ ok: true, serverTime: 'T', version: '1.2' });
  });
  it('rejects a bad URL or empty passphrase without any request', async () => {
    const never = (async () => { throw new Error('should not fetch'); }) as unknown as typeof fetch;
    expect(await testConnection('https://x.com', 'k', never)).toMatchObject({ ok: false, kind: 'invalid' });
    expect(await testConnection(URL_OK, '  ', never)).toMatchObject({ ok: false, kind: 'invalid' });
  });
  it('wrong passphrase → unauthorized; no network → offline', async () => {
    expect(await testConnection(URL_OK, 'bad', resp({ ok: false, error: 'unauthorized', message: 'Wrong passphrase' }))).toMatchObject({ ok: false, kind: 'unauthorized' });
    const off = (async () => { throw new TypeError('x'); }) as unknown as typeof fetch;
    expect(await testConnection(URL_OK, 'k', off)).toMatchObject({ ok: false, kind: 'offline' });
  });
});
