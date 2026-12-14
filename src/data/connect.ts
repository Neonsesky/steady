import { rpc } from './sync';

export type ConnectResult =
  | { ok: true; serverTime: string; version: string }
  | { ok: false; kind: 'offline' | 'unauthorized' | 'locked' | 'error' | 'invalid'; message: string };

/** Accepts a Google Apps Script web-app URL, or the loopback mock (the only places the CSP lets us talk to). */
export function isScriptUrl(url: string): boolean {
  try {
    const u = new URL(url.trim());
    if (u.protocol === 'http:' && u.hostname === '127.0.0.1') return true; // the local mock server used in tests
    return u.protocol === 'https:' && (u.hostname === 'script.google.com' || u.hostname.endsWith('.googleusercontent.com'));
  } catch { return false; }
}

/** Setup screen "Test connection": a ping with the passphrase. */
export async function testConnection(url: string, key: string, f?: typeof fetch): Promise<ConnectResult> {
  const u = url.trim();
  if (!isScriptUrl(u)) return { ok: false, kind: 'invalid', message: 'That does not look like a Google Apps Script web-app link.' };
  if (!key.trim()) return { ok: false, kind: 'invalid', message: 'Enter the passphrase.' };
  const r = await rpc<{ server_time: string; version: string }>({ url: u, key: key.trim(), fetch: f }, 'ping');
  if (r.ok) return { ok: true, serverTime: r.data.server_time, version: r.data.version };
  return { ok: false, kind: r.kind, message: r.message };
}
