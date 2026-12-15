import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createMock } from '../mock-server.mjs';
import { loadGas } from './gas-harness.mjs';

const KEY = 'steady-test-key-0123456789abcdef';
const T = (n) => `2026-12-${String(n).padStart(2, '0')}T10:00:00.000Z`;
const habit = (id, updated_at, extra = {}) => ({ id, name: 'Water', icon: 'glass', kind: 'volume', unit: 'ml', fullTarget: 2500, minTarget: 1500, fullLabel: '2.5 L', minLabel: '1.5 L', order: 1, archived: false, gentleKeep: true, updated_at, deleted: false, ...extra });
const log = (date, habitId, updated_at, extra = {}) => ({ id: `${date}:${habitId}`, date, habitId, value: 1800, level: 'min', note: '', updated_at, deleted: false, ...extra });
const day = (date, updated_at, extra = {}) => ({ date, gentle: false, gentleReason: '', focusDone: true, mood: 4, energy: null, updated_at, deleted: false, ...extra });
const workout = (id, updated_at, extra = {}) => ({ id, date: '2026-12-02', type: 'pilates', routineId: null, minutes: 35, effort: 3, note: '', updated_at, deleted: false, ...extra });
const body = (id, updated_at, extra = {}) => ({ id, date: '2026-12-02', weightKg: 67.4, waistCm: null, hipsCm: null, chestCm: null, armCm: null, thighCm: null, note: '', updated_at, deleted: false, ...extra });
const journal = (date, updated_at, extra = {}) => ({ date, promptId: 'p12', answer: 'A slow morning.', gratitude: ['tea', 'sun', 'N'], updated_at, deleted: false, ...extra });
const note = (id, updated_at, extra = {}) => ({ id, text: 'proud of you', from: 'Nirsh', created_at: updated_at, dismissed: false, updated_at, deleted: false, ...extra });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const gsSeed = () => JSON.parse(fs.readFileSync(new URL('../letters.seed.json', import.meta.url), 'utf8'));

function suite(label, makeBackend) {
  describe(label, () => {
    let be, call;
    before(async () => { be = await makeBackend(); call = (b) => be.call({ key: KEY, ...b }); });
    after(async () => { await be.stop?.(); });

    test('auth fails with wrong or missing key', async () => {
      assert.equal((await be.call({ key: 'nope', action: 'ping' })).error, 'unauthorized');
      assert.equal((await be.call({ action: 'ping' })).error, 'unauthorized');
      assert.equal((await be.call({ key: 'nope', action: 'pull', since: null })).error, 'unauthorized');
      assert.equal((await be.call({ key: KEY, action: 'pull', since: null })).ok, true);
    });

    test('bad requests', async () => {
      assert.equal((await be.call('not json')).error, 'bad_request');
      assert.equal((await call({ action: 'wat' })).error, 'bad_request');
      assert.equal((await call({ action: 'push', ops: [{ kind: 'nope' }] })).error, 'bad_request');
      assert.equal((await call({ action: 'push', ops: [{ kind: 'habit', row: { name: 'no id' } }] })).error, 'bad_request');
      assert.equal((await call({ action: 'push', ops: [{ kind: 'setting', value: 1 }] })).error, 'bad_request');
      assert.equal((await call({ action: 'push' })).error, 'bad_request');
      const big = Array.from({ length: 101 }, (_, i) => ({ kind: 'log', row: log('2026-12-01', `h${i}`, T(1)) }));
      assert.equal((await call({ action: 'push', ops: big })).error, 'bad_request');
      // a malformed op writes nothing from the same batch
      await call({ action: 'push', ops: [{ kind: 'habit', row: habit('should-not-exist', T(1)) }, { kind: 'bogus' }] });
      assert.ok(!(await call({ action: 'pull', since: null })).habits.some((h) => h.id === 'should-not-exist'));
    });

    test('ping', async () => {
      const r = await call({ action: 'ping' });
      assert.equal(r.ok, true);
      assert.ok(!Number.isNaN(Date.parse(r.server_time)));
      assert.ok(r.version);
    });

    test('empty pull has every collection', async () => {
      const r = await call({ action: 'pull', since: null });
      for (const k of ['habits', 'logs', 'days', 'workouts', 'body', 'journal', 'notes', 'letters']) assert.ok(Array.isArray(r[k]), k);
      assert.deepEqual(r.settings, {});
    });

    test('push + pull round trip across all seven kinds, JSON and types intact', async () => {
      const r = await call({ action: 'push', ops: [
        { kind: 'habit', row: habit('h1', T(1)) },
        { kind: 'habit', row: habit('h2', T(1), { name: 'Read', kind: 'check', unit: '', fullTarget: 1, minTarget: 1, gentleKeep: false, archived: true }) },
        { kind: 'log', row: log('2026-12-01', 'h1', T(1), { note: 'two bottles', level: 'full' }) },
        { kind: 'day', row: day('2026-12-01', T(1), { gentle: true, gentleReason: 'period', mood: null, energy: 2 }) },
        { kind: 'workout', row: workout('w1', T(1)) },
        { kind: 'body', row: body('b1', T(1), { waistCm: 71.5 }) },
        { kind: 'journal', row: journal('2026-12-01', T(1)) },
        { kind: 'note', row: note('n1', T(1)) },
      ] });
      assert.deepEqual([r.ok, r.applied, r.rejected], [true, 8, 0]);
      const p = await call({ action: 'pull', since: null });
      const h1 = p.habits.find((h) => h.id === 'h1');
      assert.deepEqual([h1.fullTarget, h1.minTarget, h1.order, h1.archived, h1.gentleKeep, h1.deleted], [2500, 1500, 1, false, true, false]);
      assert.equal(h1.fullLabel, '2.5 L');
      assert.ok(h1.server_updated_at);
      const h2 = p.habits.find((h) => h.id === 'h2');
      assert.deepEqual([h2.archived, h2.gentleKeep, h2.unit], [true, false, '']);
      const l = p.logs.find((x) => x.id === '2026-12-01:h1');
      assert.deepEqual([l.value, l.level, l.note, l.habitId, l.date], [1800, 'full', 'two bottles', 'h1', '2026-12-01']);
      const d = p.days.find((x) => x.date === '2026-12-01');
      assert.deepEqual([d.gentle, d.gentleReason, d.focusDone, d.mood, d.energy], [true, 'period', true, null, 2]);
      const w = p.workouts.find((x) => x.id === 'w1');
      assert.deepEqual([w.type, w.minutes, w.effort, w.routineId], ['pilates', 35, 3, '']);
      const b = p.body.find((x) => x.id === 'b1');
      assert.deepEqual([b.weightKg, b.waistCm, b.hipsCm], [67.4, 71.5, null]);
      const j = p.journal.find((x) => x.date === '2026-12-01');
      assert.deepEqual(j.gratitude, ['tea', 'sun', 'N']);
      assert.equal(j.answer, 'A slow morning.');
      const n = p.notes.find((x) => x.id === 'n1');
      assert.deepEqual([n.text, n.from, n.dismissed, n.deleted], ['proud of you', 'Nirsh', false, false]);
    });

    test('unknown row fields are ignored, not stored', async () => {
      const r = await call({ action: 'push', ops: [{ kind: 'habit', row: habit('h3', T(1), { sneaky: 'x' }) }] });
      assert.equal(r.applied, 1);
      assert.ok(!('sneaky' in (await call({ action: 'pull', since: null })).habits.find((h) => h.id === 'h3')));
    });

    test('LWW: older rejected, newer wins, equal incoming wins', async () => {
      const r1 = await call({ action: 'push', ops: [{ kind: 'habit', row: habit('h1', T(0), { name: 'Old' }) }] });
      assert.deepEqual([r1.applied, r1.rejected], [0, 1]);
      let h = (await call({ action: 'pull', since: null })).habits.find((x) => x.id === 'h1');
      assert.equal(h.name, 'Water');
      const r2 = await call({ action: 'push', ops: [{ kind: 'habit', row: habit('h1', T(9), { name: 'New' }) }] });
      assert.deepEqual([r2.applied, r2.rejected], [1, 0]);
      h = (await call({ action: 'pull', since: null })).habits.find((x) => x.id === 'h1');
      assert.equal(h.name, 'New');
      const r3 = await call({ action: 'push', ops: [{ kind: 'habit', row: habit('h1', T(9), { name: 'Tie' }) }] });
      assert.equal(r3.applied, 1);
      h = (await call({ action: 'pull', since: null })).habits.find((x) => x.id === 'h1');
      assert.equal(h.name, 'Tie');
      // days upsert by date, journal by date, logs by composite id
      assert.equal((await call({ action: 'push', ops: [{ kind: 'day', row: day('2026-12-01', T(0), { mood: 1 }) }] })).rejected, 1);
      assert.equal((await call({ action: 'push', ops: [{ kind: 'day', row: day('2026-12-01', T(10), { mood: 5, gentle: false, gentleReason: '' }) }] })).applied, 1);
      const days = (await call({ action: 'pull', since: null })).days.filter((x) => x.date === '2026-12-01');
      assert.equal(days.length, 1);
      assert.deepEqual([days[0].mood, days[0].gentle], [5, false]);
      assert.equal((await call({ action: 'push', ops: [{ kind: 'journal', row: journal('2026-12-01', T(0), { answer: 'stale' }) }] })).rejected, 1);
      assert.equal((await call({ action: 'push', ops: [{ kind: 'log', row: log('2026-12-01', 'h1', T(2), { value: 2600, level: 'full' }) }] })).applied, 1);
      const logs = (await call({ action: 'pull', since: null })).logs.filter((x) => x.id === '2026-12-01:h1');
      assert.deepEqual([logs.length, logs[0].value], [1, 2600]);
    });

    test('duplicate ids inside one batch: newest survives, later wins on ties', async () => {
      const r = await call({ action: 'push', ops: [
        { kind: 'workout', row: workout('wd', T(5), { minutes: 50 }) },
        { kind: 'workout', row: workout('wd', T(4), { minutes: 10 }) },
        { kind: 'workout', row: workout('wt', T(5), { minutes: 1 }) },
        { kind: 'workout', row: workout('wt', T(5), { minutes: 2 }) },
      ] });
      assert.equal(r.applied, 2);
      const p = (await call({ action: 'pull', since: null })).workouts;
      assert.equal(p.find((x) => x.id === 'wd').minutes, 50);
      assert.equal(p.find((x) => x.id === 'wt').minutes, 2);
    });

    test('a full batch of 100 is accepted', async () => {
      const ops = Array.from({ length: 100 }, (_, i) => ({ kind: 'log', row: log('2026-11-01', `bulk${i}`, T(3)) }));
      const r = await call({ action: 'push', ops });
      assert.deepEqual([r.ok, r.applied], [true, 100]);
    });

    test('since filtering uses server_updated_at, not the client clock', async () => {
      const first = await call({ action: 'pull', since: null });
      const t = first.server_time;
      await sleep(5);
      let again = await call({ action: 'pull', since: t });
      const count = (r) => ['habits', 'logs', 'days', 'workouts', 'body', 'journal', 'notes'].reduce((n, k) => n + r[k].length, 0);
      assert.equal(count(again), 0);
      assert.equal(again.letters.length, first.letters.length, 'letters always come back whole');
      await call({ action: 'push', ops: [{ kind: 'body', row: body('b-late', '2020-01-01T00:00:00.000Z') }] }); // phone clock far in the past
      again = await call({ action: 'pull', since: t });
      assert.deepEqual(again.body.map((x) => x.id), ['b-late']);
      assert.equal(count(again), 1);
    });

    test('soft delete round trips', async () => {
      await call({ action: 'push', ops: [{ kind: 'note', row: note('n1', T(20), { deleted: true, dismissed: true }) }] });
      const n = (await call({ action: 'pull', since: null })).notes.find((x) => x.id === 'n1');
      assert.deepEqual([n.deleted, n.dismissed], [true, true]);
    });

    test('settings: string values, only changed ones since', async () => {
      const r = await call({ action: 'push', ops: [{ kind: 'setting', key: 'reminderMorning', value: '07:30' }, { kind: 'setting', key: 'trainingDays', value: [1, 3, 5] }, { kind: 'setting', key: 'remindersOn', value: true }] });
      assert.equal(r.applied, 3);
      let pulled = await call({ action: 'pull', since: null });
      assert.deepEqual(pulled.settings, { reminderMorning: '07:30', trainingDays: '[1,3,5]', remindersOn: 'true' });
      await call({ action: 'push', ops: [{ kind: 'setting', key: 'reminderMorning', value: '08:00' }] });
      pulled = await call({ action: 'pull', since: null });
      assert.equal(pulled.settings.reminderMorning, '08:00');
      const t = pulled.server_time;
      await sleep(5);
      assert.deepEqual((await call({ action: 'pull', since: t })).settings, {});
    });

    test('Notes typed by hand in the Sheet appear in pull', async () => {
      const before = await call({ action: 'pull', since: null });
      await be.typeNote('Dinner is on me tonight.');
      const after = await call({ action: 'pull', since: before.server_time });
      assert.equal(after.notes.length, 1);
      const n = after.notes[0];
      assert.deepEqual([n.text, n.from, n.dismissed, n.deleted], ['Dinner is on me tonight.', 'Nirsh', false, false]);
      assert.ok(n.id && n.created_at && n.updated_at && n.server_updated_at);
      // and she can dismiss it
      const r = await call({ action: 'push', ops: [{ kind: 'note', row: { ...n, dismissed: true, updated_at: new Date(Date.now() + 60000).toISOString() } }] });
      assert.equal(r.applied, 1);
      assert.equal((await call({ action: 'pull', since: null })).notes.find((x) => x.id === n.id).dismissed, true);
    });

    test('letters are seeded and come back ordered', async () => {
      const r = await call({ action: 'pull', since: null });
      assert.deepEqual(r.letters.map((l) => l.id).sort(), gsSeed().map((l) => l.id).sort());
      const l0 = r.letters[0];
      assert.deepEqual(Object.keys(l0).sort(), ['body', 'id', 'kind', 'title', 'unlock_day']);
      assert.equal(typeof l0.unlock_day, 'number');
      assert.deepEqual(r.letters.map((l) => l.unlock_day), [...r.letters.map((l) => l.unlock_day)].sort((a, b) => a - b));
    });

    test('specimens are seeded and come back whole, with numeric days', async () => {
      const r = await call({ action: 'pull', since: null });
      assert.equal(r.specimens.length, 40);
      assert.deepEqual(Object.keys(r.specimens[0]).sort(), ['day', 'description', 'id', 'latin', 'name']);
      const crown = r.specimens.find((x) => x.id === 'sp-crown');
      assert.equal(crown.day, 75);
      assert.equal(typeof crown.day, 'number');
      assert.equal(r.specimens.find((x) => x.id === 'oak').day, 0);
    });

    test('calendar.sync: creates 7 days of events, is idempotent, follows time changes, removes when off', async () => {
      const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); const p = (v) => String(v).padStart(2, '0'); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`; };
      // times chosen so "today" has already passed or not doesn't matter: use 23:58 / 23:59 for deterministic counts
      const baseReq = { action: 'calendar.sync', startDate: d(-3), reminderMorning: '23:57', reminderEvening: '23:58', remindersOn: true };
      const first = await call(baseReq);
      assert.deepEqual([first.ok, first.created, first.removed], [true, 14, 0]);
      assert.deepEqual(await call(baseReq), { ok: true, created: 0, removed: 0 });
      const moved = await call({ ...baseReq, reminderEvening: '23:59' });
      assert.deepEqual([moved.created, moved.removed], [7, 7]);
      const noEvening = await call({ ...baseReq, reminderEvening: '' });
      assert.deepEqual([noEvening.created, noEvening.removed], [0, 7]);
      const off = await call({ ...baseReq, remindersOn: false });
      assert.deepEqual([off.created, off.removed], [0, 7]);
      assert.deepEqual(await call({ ...baseReq, remindersOn: false }), { ok: true, created: 0, removed: 0 });
      // after day 75 everything is removed and nothing is created
      await call(baseReq);
      const done = await call({ ...baseReq, startDate: d(-75) });
      assert.deepEqual([done.created, done.removed], [0, 14]);
      // 3 days left of the challenge → only 3 days of events
      const tail = await call({ ...baseReq, startDate: d(-72) });
      assert.deepEqual([tail.created, tail.removed], [6, 0]);
      await call({ ...baseReq, remindersOn: false });
      await be.afterCalendar?.(call);
    });
  });
}

// ── mock over real HTTP ──
suite('mock server (HTTP)', async () => {
  const mock = createMock({ key: KEY });
  await new Promise((r) => mock.server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${mock.server.address().port}/`;
  const call = async (body) => {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
    assert.equal(res.headers.get('access-control-allow-origin'), '*');
    return res.json();
  };
  return {
    call,
    stop: () => new Promise((r) => mock.server.close(r)),
    typeNote: (text) => call({ key: KEY, action: 'debug.addNote', text }),
    afterCalendar: async () => {
      const st = await call({ key: KEY, action: 'debug.state' });
      assert.equal(st.calendar.events.length, 0);
      assert.ok(st.calendar.calls.length >= 9);
      assert.ok(st.calendar.calls.every((c) => c.created !== undefined));
    },
  };
});

describe('mock server extras', () => {
  test('GET health, OPTIONS CORS', async () => {
    const { server } = createMock({ key: KEY });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const base = `http://127.0.0.1:${server.address().port}/`;
    assert.deepEqual(await (await fetch(base)).json(), { ok: true });
    const o = await fetch(base, { method: 'OPTIONS' });
    assert.equal(o.status, 204);
    assert.equal(o.headers.get('access-control-allow-origin'), '*');
    await new Promise((r) => server.close(r));
  });
});

// ── real Code.gs in a vm ──
suite('Code.gs (vm harness)', async () => {
  const g = loadGas();
  assert.equal((await g.call({ key: 'x', action: 'ping' })).error, 'server'); // before setup: no key set
  g.ctx.setup();
  assert.match(g.props.APP_KEY, /^[0-9a-f-]{32,}$/);
  assert.ok(g.out.log.some((l) => l.includes(g.props.APP_KEY)));
  g.props.APP_KEY = KEY; // tests use a fixed key
  return {
    call: g.call,
    g,
    // what Nirsh does: type text into the next empty row of Notes. The onEdit simple trigger fires for the edit.
    typeNote: async (text) => {
      const sh = g.sheets.Notes;
      const row = sh.getLastRow() + 1;
      const textCol = sh.grid[0].indexOf('text') + 1;
      sh.getRange(row, textCol).setValues([[text]]);
      g.ctx.onEdit({ range: sh.getRange(row, textCol) });
    },
    afterCalendar: async () => {
      const cal = g.calendars[0];
      assert.equal(cal.name, '75 Steady');
      assert.equal(g.calendars.length, 1);
      assert.equal(cal.events.length, 0);
    },
  };
});
