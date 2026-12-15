#!/usr/bin/env node
// 75 Steady mock Apps Script server: same protocol as Code.gs, in memory, zero dependencies.
// Env: MOCK_PORT (default 8787), APP_KEY (default below, must be 24+ chars like the real script). Binds 127.0.0.1 only.
// Beyond the protocol it offers mock-only helpers for e2e: `debug.state`, `debug.addNote {text}` (= Nirsh typing a row
// in the Notes tab) and `debug.reset`.
import http from 'node:http';
import vm from 'node:vm';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

// The mock serialises rows and plans reminders with the real functions from Code.gs (loaded in a vm; Code.gs has no
// top-level side effects), so the two can never disagree about columns, JSON handling or which reminder fires when.
const gs = vm.createContext({});
vm.runInContext(fs.readFileSync(new URL('./Code.gs', import.meta.url), 'utf8'), gs, { filename: 'Code.gs' });
const plain = (x) => JSON.parse(JSON.stringify(x));
const SCHEMA = plain(gs.SCHEMA);
const KIND_TAB = plain(gs.KIND_TAB);
const PULL_FIELDS = plain(gs.PULL_FIELDS);
const seedLetters = () => plain(gs.LETTERS_SEED).map((l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, String(v)])));
const seedSpecimens = () => plain(gs.SPECIMENS_SEED).map((l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, String(v)])));
const pad2 = (n) => String(n).padStart(2, '0');
const localIso = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

const VERSION = gs.VERSION;
const DEFAULT_KEY = 'steady-test-key-0123456789abcdef';
const MIN_KEY_LEN = 24, MAX_FAILS = 10, FAIL_WINDOW_MS = 3600000, LOCK_MS = 3600000, MAX_BODY = 1048576, MAX_OPS = 100;

export function createMock({ key = DEFAULT_KEY, clock = Date.now } = {}) {
  const fresh = () => {
    const tables = {};
    for (const name of Object.keys(SCHEMA)) tables[name] = new Map(); // tab → Map(identity → row of text cells)
    for (const l of seedLetters()) tables.Letters.set(l.id, l);
    for (const l of seedSpecimens()) tables.Specimens.set(l.id, l);
    return { tables, calendar: { calls: [], events: [] }, log: [] };
  };
  const state = fresh();
  let lastStamp = '';
  const now = () => {
    let t = new Date(clock()).toISOString();
    if (t <= lastStamp) t = new Date(Date.parse(lastStamp) + 1).toISOString(); // strictly increasing
    lastStamp = t;
    return t;
  };
  const s = (v) => (v === null || v === undefined ? '' : String(v).trim());
  const err = (error, message) => ({ ok: false, error, message });
  const addLog = (action, detail) => state.log.push({ timestamp: now(), action, detail });

  // Brute-force lockout, same rules as Code.gs: 10 wrong keys in an hour lock every request for an hour.
  let auth = { n: 0, t0: 0, lockUntil: 0 };
  const isLocked = () => auth.lockUntil > clock();
  const lockedReply = () => err('locked', 'Too many wrong tries. Locked for an hour.');
  function recordFail() {
    const t = clock();
    if (!auth.t0 || t - auth.t0 > FAIL_WINDOW_MS || (auth.lockUntil && auth.lockUntil <= t)) auth = { n: 0, t0: t, lockUntil: 0 };
    auth.n++;
    addLog('auth_fail', `count=${auth.n}`);
    if (auth.n >= MAX_FAILS) { auth.lockUntil = t + LOCK_MS; addLog('locked', `after ${auth.n} wrong keys, for 60 min`); }
  }
  const timingSafe = (a, b) => {
    if (typeof a !== 'string') return false;
    let diff = a.length ^ b.length;
    for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
    return diff === 0;
  };

  /** Rows are stored as the same text cells the Sheet would hold; unknown columns are simply never touched. */
  function upsert(tab, cells, t) {
    const idCol = SCHEMA[tab].key;
    const id = cells[idCol];
    const cur = state.tables[tab].get(id);
    if (cur && cur.updated_at && cells.updated_at && cells.updated_at < cur.updated_at) return false;
    state.tables[tab].set(id, { ...(cur || {}), ...cells, server_updated_at: t });
    return true;
  }
  const dedupe = (list, idCol) => {
    const best = new Map();
    for (const c of list) {
      const cur = best.get(c[idCol]);
      if (!cur || s(c.updated_at) >= s(cur.updated_at)) best.set(c[idCol], c);
    }
    return [...best.values()];
  };
  const toObj = (tab, cells) => {
    const o = {};
    for (const [name, type] of SCHEMA[tab].cols) o[name] = gs.fromCell_(type, cells[name] ?? '');
    return o;
  };
  /** What onEdit/healNotes_ do to a row typed by hand in the Notes tab. */
  function addHandNote(text) {
    const t = now();
    const id = `hand-${state.tables.Notes.size + 1}`;
    state.tables.Notes.set(id, { id, text, from: 'Nirsh', created_at: t, dismissed: 'false', updated_at: t, deleted: 'false', server_updated_at: t });
    return id;
  }

  function handle(req) {
    if (!req || typeof req !== 'object') return err('bad_request', 'Body must be JSON.');
    if (isLocked()) return lockedReply();
    if (typeof key !== 'string' || key.length < MIN_KEY_LEN) return err('server', 'Run setup() — passphrase not set or too short');
    if (!timingSafe(req.key, key)) { recordFail(); return err('unauthorized', 'Wrong or missing key.'); }
    if (auth.n || auth.lockUntil) auth = { n: 0, t0: 0, lockUntil: 0 };
    switch (req.action) {
      case 'auth.check': return { ok: true };
      case 'ping': return { ok: true, server_time: now(), version: VERSION };
      case 'pull': {
        const since = req.since === undefined || req.since === null || req.since === '' ? null : String(req.since);
        const newer = (r) => since === null || s(r.server_updated_at) > since;
        const out = { ok: true, server_time: now() };
        for (const [field, tab] of PULL_FIELDS) {
          out[field] = [...state.tables[tab].values()].filter(newer).map((r) => ({ ...toObj(tab, r), server_updated_at: s(r.server_updated_at) }));
        }
        out.letters = [...state.tables.Letters.values()].map((r) => toObj('Letters', r)).sort((a, b) => a.unlock_day - b.unlock_day);
        out.specimens = [...state.tables.Specimens.values()].map((r) => toObj('Specimens', r));
        out.settings = {};
        for (const [k, v] of state.tables.Settings) if (newer(v)) out.settings[k] = v.value;
        return out;
      }
      case 'push': {
        if (!Array.isArray(req.ops)) return err('bad_request', 'ops must be an array.');
        if (req.ops.length > MAX_OPS) return err('bad_request', `At most ${MAX_OPS} ops per push.`);
        const buckets = {};
        const settings = new Map();
        const t = now();
        for (const op of req.ops) {
          if (!op || typeof op !== 'object') return err('bad_request', 'Bad op.');
          if (op.kind === 'setting') {
            if (typeof op.key !== 'string' || !op.key) return err('bad_request', 'Unknown or incomplete op.');
            const v = op.value === null || op.value === undefined ? '' : typeof op.value === 'object' ? JSON.stringify(op.value) : String(op.value);
            settings.set(op.key, { key: op.key, value: v, updated_at: t });
            continue;
          }
          const tab = KIND_TAB[op.kind];
          if (!tab || !op.row || typeof op.row !== 'object' || !s(op.row[SCHEMA[tab].key])) return err('bad_request', 'Unknown or incomplete op.');
          (buckets[tab] ||= []).push(plain(gs.objToCells_(tab, op.row)));
        }
        let applied = 0, rejected = 0;
        for (const [tab, list] of Object.entries(buckets)) {
          for (const cells of dedupe(list, SCHEMA[tab].key)) (upsert(tab, cells, t) ? applied++ : rejected++);
        }
        for (const row of settings.values()) { upsert('Settings', row, t); applied++; }
        addLog('push', `ops=${req.ops.length} applied=${applied} rejected=${rejected}`);
        return { ok: true, server_time: t, applied, rejected };
      }
      case 'calendar.sync': {
        const t = new Date(clock());
        const payload = { ...req };
        delete payload.key; delete payload.action;
        const plan = plain(gs.planReminders_(payload, localIso(t), t.getHours() * 60 + t.getMinutes()));
        const k = (e) => `${e.date}|${e.kind}|${pad2(e.hour)}${pad2(e.minute)}`;
        const prev = state.calendar.events;
        const wantKeys = new Set(plan.map(k));
        const events = prev.filter((e) => wantKeys.has(k(e)));
        const have = new Set(events.map(k));
        let created = 0;
        for (const e of plan) {
          if (have.has(k(e)) || e.passed) continue;
          const pool = gs.REMINDERS[e.kind];
          events.push({ date: e.date, kind: e.kind, hour: e.hour, minute: e.minute, minutes: 15, popupMinutes: 0, title: String(pool[Math.floor(Math.random() * pool.length)]).replace('{day}', e.day) });
          created++;
        }
        const removed = prev.length - (events.length - created);
        state.calendar.events = events;
        state.calendar.calls.push({ ...payload, created, removed });
        addLog('calendar.sync', `created=${created} removed=${removed}`);
        return { ok: true, created, removed };
      }
      case 'debug.addNote': { const id = addHandNote(String(req.text ?? '')); return { ok: true, id }; }
      case 'debug.reset': { Object.assign(state, fresh()); return { ok: true }; }
      case 'debug.state':
        return { ok: true, tables: Object.fromEntries(Object.entries(state.tables).map(([n, m]) => [n, [...m.values()]])), calendar: state.calendar, log: state.log };
      default: return err('bad_request', 'Unknown action.');
    }
  }

  /** Raw request text in, reply object out: lock check, size limit, JSON parse, then handle(). */
  function handleRaw(text) {
    if (isLocked()) return lockedReply();
    if (typeof text !== 'string' || text.length > MAX_BODY) return err('bad_request', 'Request is empty or too large.');
    let req;
    try { req = JSON.parse(text); } catch { return err('bad_request', 'Body must be JSON.'); }
    return handle(req);
  }

  const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
  const server = http.createServer((rq, rs) => {
    const send = (obj) => { rs.writeHead(200, { ...CORS, 'Content-Type': 'application/json; charset=utf-8' }); rs.end(JSON.stringify(obj)); };
    if (rq.method === 'OPTIONS') { rs.writeHead(204, CORS); return rs.end(); }
    if (rq.method === 'GET') return send({ ok: true });
    if (rq.method !== 'POST') return send(err('bad_request', 'Use POST.'));
    let body = '', over = false;
    rq.on('data', (c) => { if (over) return; body += c; if (body.length > MAX_BODY) over = true; });
    rq.on('end', () => send(handleRaw(over ? 'x'.repeat(MAX_BODY + 1) : body)));
  });
  return { server, state, handle, handleRaw };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const port = Number(process.env.MOCK_PORT || 8787);
  const { server } = createMock({ key: process.env.APP_KEY || DEFAULT_KEY });
  server.listen(port, '127.0.0.1', () => console.log(`75 steady mock on http://127.0.0.1:${port}`));
}
