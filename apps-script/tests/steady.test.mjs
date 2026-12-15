import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { loadGas } from './gas-harness.mjs';

const DAY = 86400000;
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const at = (isoDate, h = 0, m = 0) => { const [y, mo, d] = isoDate.split('-').map(Number); return new Date(y, mo - 1, d, h, m).getTime(); };
const add = (isoDate, n) => iso(new Date(at(isoDate) + n * DAY + 3600000));
const plain = (x) => JSON.parse(JSON.stringify(x));
const TODAY = '2026-12-13';

function gas(nowMs = at(TODAY, 7)) {
  const g = loadGas();
  g.ctx.setup();
  g.setNow(nowMs);
  const key = g.props.APP_KEY;
  const sync = (p) => g.call({ key, action: 'calendar.sync', ...p });
  const own = () => g.calendars[0]?.events.filter((e) => e.raw.tags.steady75 === '1') ?? [];
  return { g, key, sync, own, plan: (p, mins = 7 * 60) => plain(g.ctx.planReminders_(p, TODAY, mins)) };
}
const base = (over = {}) => ({ startDate: add(TODAY, -10), reminderMorning: '08:00', reminderEvening: '20:30', remindersOn: true, ...over });

describe('Code.gs: setup, schema, seeds', () => {
  test('setup creates the eleven tabs with headers, text format, a trigger, and seeds Letters and Specimens once', () => {
    const { g } = gas();
    assert.deepEqual(Object.keys(g.sheets), ['Habits', 'Logs', 'Days', 'Workouts', 'Body', 'Journal', 'Notes', 'Letters', 'Specimens', 'Settings', 'Log']);
    assert.deepEqual(g.sheets.Specimens.grid[0], ['id', 'day', 'name', 'latin', 'description']);
    assert.equal(g.sheets.Specimens.grid.length - 1, 40);
    assert.deepEqual(g.sheets.Letters.grid[0], ['id', 'unlock_day', 'kind', 'title', 'body']);
    assert.deepEqual(g.sheets.Habits.grid[0].slice(0, 3), ['id', 'name', 'icon']);
    assert.ok(g.sheets.Habits.grid[0].includes('server_updated_at'));
    for (const sh of Object.values(g.sheets)) assert.ok([...sh.formats].some((f) => f.startsWith('@')), sh.name);
    assert.equal(g.triggers.length, 1);
    const seeded = g.sheets.Letters.grid.length - 1;
    assert.ok(seeded >= 2);
    g.sheets.Letters.grid[1][3] = 'Edited by Nirsh';
    g.ctx.setup();
    assert.equal(g.sheets.Letters.grid.length - 1, seeded, 'second setup must not duplicate');
    assert.equal(g.sheets.Letters.grid[1][3], 'Edited by Nirsh', 'and must not overwrite edits');
    assert.equal(g.triggers.length, 1);
  });

  test('Specimens rows edited in the Sheet come back on pull; a new id is a Just-ours row', async () => {
    const { g, key } = gas();
    const t = g.sheets.Specimens;
    const oak = t.grid.findIndex((r) => r[0] === 'oak');
    t.grid[oak][2] = 'Big old oak';
    t.grid.push(['lily', '27', 'Lily', 'Lilium nostrum', 'Ours.']);
    g.ctx.setup();
    assert.equal(t.grid.length - 1, 41, 'second setup must not reseed');
    const sp = (await g.call({ key, action: 'pull', since: null })).specimens;
    assert.equal(sp.find((x) => x.id === 'oak').name, 'Big old oak');
    assert.deepEqual(sp.find((x) => x.id === 'lily'), { id: 'lily', day: 27, name: 'Lily', latin: 'Lilium nostrum', description: 'Ours.' });
  });

  test('Habits are not seeded server-side', () => {
    const { g } = gas();
    assert.equal(g.sheets.Habits.grid.length, 1);
  });

  test('Code.gs carries the same specimens as the bundled content', () => {
    execFileSync('node', [new URL('../inline-specimens.mjs', import.meta.url).pathname, '--check']);
  });

  test('Code.gs carries the same letters as letters.seed.json', () => {
    execFileSync('node', [new URL('../inline-letters.mjs', import.meta.url).pathname, '--check']);
  });

  test('selfTest passes on a fresh setup and leaves no test row behind', () => {
    const { g } = gas();
    const out = g.ctx.selfTest();
    assert.ok(!/FAIL/.test(out), out);
    assert.equal((out.match(/PASS/g) || []).length, 7);
    assert.equal(g.sheets.Habits.grid.length, 1);
    assert.ok(!g.sheets.Habits.grid.some((r) => r.includes('__selftest__')));
  });

  test('selfTest reports a missing setup instead of throwing', () => {
    const g = loadGas();
    const out = g.ctx.selfTest();
    assert.match(out, /FAIL  passphrase set/);
  });
});

describe('Code.gs: sheet behaviour', () => {
  test('columns are found by header name; unknown columns and their data survive pushes', async () => {
    const { g, key } = gas();
    const sh = g.sheets.Habits;
    // Nirsh reorders columns and adds his own
    const hdr = sh.grid[0];
    const nameIdx = hdr.indexOf('name'), idIdx = hdr.indexOf('id');
    [hdr[idIdx], hdr[nameIdx]] = [hdr[nameIdx], hdr[idIdx]];
    hdr.push('my_comment');
    const row = (id, name, comment) => { const r = hdr.map(() => ''); r[hdr.indexOf('id')] = id; r[hdr.indexOf('name')] = name; r[hdr.length - 1] = comment; r[hdr.indexOf('updated_at')] = '2026-12-01T00:00:00.000Z'; return r; };
    sh.grid.push(row('h1', 'Water', 'keep me'));
    const r = await g.call({ key, action: 'push', ops: [{ kind: 'habit', row: { id: 'h1', name: 'Water (2.5 L)', updated_at: '2026-12-02T00:00:00.000Z' } }] });
    assert.equal(r.applied, 1);
    const stored = sh.grid[1];
    assert.equal(stored[hdr.indexOf('name')], 'Water (2.5 L)');
    assert.equal(stored[hdr.indexOf('my_comment')], 'keep me');
    assert.equal(sh.grid.length, 2, 'matched the row by id, no duplicate');
    const pulled = await g.call({ key, action: 'pull', since: null });
    assert.equal(pulled.habits[0].name, 'Water (2.5 L)');
  });

  test('cells are text: JSON columns are stringified, numbers and booleans are strings', async () => {
    const { g, key } = gas();
    await g.call({ key, action: 'push', ops: [
      { kind: 'journal', row: { date: '2026-12-01', promptId: 'p1', answer: 'x', gratitude: ['a', 'b', 'c'], updated_at: '2026-12-01T00:00:00.000Z', deleted: false } },
      { kind: 'body', row: { id: 'b1', date: '2026-12-01', weightKg: 66.9, waistCm: null, updated_at: '2026-12-01T00:00:00.000Z', deleted: false } },
    ] });
    const jr = g.sheets.Journal.grid[1];
    const jh = g.sheets.Journal.grid[0];
    assert.equal(jr[jh.indexOf('gratitude')], '["a","b","c"]');
    assert.equal(jr[jh.indexOf('date')], '2026-12-01');
    assert.equal(jr[jh.indexOf('deleted')], 'false');
    const br = g.sheets.Body.grid[1], bh = g.sheets.Body.grid[0];
    assert.equal(br[bh.indexOf('weightKg')], '66.9');
    assert.equal(br[bh.indexOf('waistCm')], '');
  });

  test('a Date object in a date cell (Sheets auto-conversion) still pulls as yyyy-mm-dd; corrupt JSON pulls as null', async () => {
    const { g, key } = gas();
    await g.call({ key, action: 'push', ops: [{ kind: 'journal', row: { date: '2026-12-01', gratitude: ['a'], updated_at: '2026-12-01T00:00:00.000Z' } }] });
    const jh = g.sheets.Journal.grid[0];
    g.sheets.Journal.grid[1][jh.indexOf('date')] = new Date(2026, 11, 1);
    g.sheets.Journal.grid[1][jh.indexOf('gratitude')] = '[broken';
    const j = (await g.call({ key, action: 'pull', since: null })).journal[0];
    assert.equal(j.date, '2026-12-01');
    assert.equal(j.gratitude, null);
  });

  test('server stamps server_updated_at itself, ignoring one sent by the client', async () => {
    const { g, key } = gas();
    await g.call({ key, action: 'push', ops: [{ kind: 'note', row: { id: 'n', text: 't', updated_at: '2020-01-01T00:00:00.000Z', server_updated_at: '1999-01-01T00:00:00.000Z' } }] });
    const n = (await g.call({ key, action: 'pull', since: null })).notes[0];
    assert.ok(n.server_updated_at > '2026');
  });

  test('log rows hold counts only, never the content of a note or journal entry', async () => {
    const { g, key } = gas();
    await g.call({ key, action: 'push', ops: [{ kind: 'journal', row: { date: '2026-12-01', answer: 'very private words', gratitude: ['secret'], updated_at: '2026-12-01T00:00:00.000Z' } }] });
    const text = JSON.stringify(g.sheets.Log.grid);
    assert.ok(text.includes('push'));
    assert.ok(!text.includes('private') && !text.includes('secret'));
  });
});

describe('Code.gs: hand-typed Notes (onEdit)', () => {
  const typed = (g, cells) => {
    const sh = g.sheets.Notes, hdr = sh.grid[0];
    const row = sh.getLastRow() + 1;
    for (const [h, v] of Object.entries(cells)) sh.getRange(row, hdr.indexOf(h) + 1).setValues([[v]]);
    return { sh, row, hdr };
  };

  test('onEdit stamps id, from, created_at, flags, updated_at and server_updated_at', async () => {
    const { g, key } = gas(at(TODAY, 9));
    const { sh, row, hdr } = typed(g, { text: 'Coffee is on me.' });
    g.ctx.onEdit({ range: sh.getRange(row, hdr.indexOf('text') + 1) });
    const cell = (h) => sh.grid[row - 1][hdr.indexOf(h)];
    assert.ok(cell('id').length >= 30);
    assert.equal(cell('from'), 'Nirsh');
    assert.equal(cell('dismissed'), 'false');
    assert.equal(cell('deleted'), 'false');
    assert.equal(cell('updated_at'), new Date(at(TODAY, 9)).toISOString());
    assert.equal(cell('server_updated_at'), cell('updated_at'));
    const pulled = await g.call({ key, action: 'pull', since: null });
    assert.deepEqual(pulled.notes.map((n) => n.text), ['Coffee is on me.']);
  });

  test('editing an existing row bumps updated_at but keeps its id; blank rows and other tabs are left alone', () => {
    const { g } = gas(at(TODAY, 9));
    const { sh, row, hdr } = typed(g, { text: 'one' });
    g.ctx.onEdit({ range: sh.getRange(row, 1) });
    const id = sh.grid[row - 1][hdr.indexOf('id')];
    g.setNow(at(TODAY, 10));
    sh.grid[row - 1][hdr.indexOf('text')] = 'one, edited';
    g.ctx.onEdit({ range: sh.getRange(row, 1) });
    assert.equal(sh.grid[row - 1][hdr.indexOf('id')], id);
    assert.equal(sh.grid[row - 1][hdr.indexOf('updated_at')], new Date(at(TODAY, 10)).toISOString());
    const before = JSON.stringify(g.sheets.Log.grid);
    g.ctx.onEdit({ range: g.sheets.Log.getRange(1, 1) }); // not a stamped tab
    g.ctx.onEdit({ range: g.sheets.Letters.getRange(2, 1) });
    g.ctx.onEdit(undefined);
    assert.equal(JSON.stringify(g.sheets.Log.grid), before);
  });

  test('a pasted row (no edit event) is healed by the next pull', async () => {
    const { g, key } = gas();
    const sh = g.sheets.Notes, hdr = sh.grid[0];
    const r = hdr.map(() => ''); r[hdr.indexOf('text')] = 'pasted in';
    sh.grid.push(r);
    const pulled = await g.call({ key, action: 'pull', since: null });
    assert.equal(pulled.notes.length, 1);
    assert.equal(pulled.notes[0].text, 'pasted in');
    assert.ok(pulled.notes[0].id);
    // stable on the next pull (healed once, not re-keyed)
    const again = await g.call({ key, action: 'pull', since: null });
    assert.equal(again.notes[0].id, pulled.notes[0].id);
  });

  test('editing a letter in the Sheet comes through the next pull', async () => {
    const { g, key } = gas();
    const sh = g.sheets.Letters, hdr = sh.grid[0];
    sh.grid[1][hdr.indexOf('title')] = 'In my own words';
    sh.grid[1][hdr.indexOf('unlock_day')] = '7';
    const l = (await g.call({ key, action: 'pull', since: null })).letters.find((x) => x.title === 'In my own words');
    assert.equal(l.unlock_day, 7);
  });
});

describe('planReminders_: which events should exist', () => {
  test('7 days, two a day, from the HH:mm times; passed times today are marked', () => {
    const { plan } = gas();
    const p = plan(base());
    assert.equal(p.length, 14);
    assert.deepEqual(p.slice(0, 2).map((e) => [e.date, e.kind, e.hour, e.minute, e.day, e.passed]), [[TODAY, 'morning', 8, 0, 11, false], [TODAY, 'evening', 20, 30, 11, false]]);
    assert.equal(p.at(-1).date, add(TODAY, 6));
    assert.equal(plan(base(), 9 * 60).find((e) => e.kind === 'morning' && e.date === TODAY).passed, true);
  });

  test('blank or invalid time = that reminder off; no start date or remindersOn false = nothing', () => {
    const { plan } = gas();
    assert.deepEqual([...new Set(plan(base({ reminderEvening: '' })).map((e) => e.kind))], ['morning']);
    assert.equal(plan(base({ reminderMorning: '25:00', reminderEvening: 'soon' })).length, 0);
    assert.equal(plan(base({ startDate: null })).length, 0);
    assert.equal(plan(base({ remindersOn: false })).length, 0);
    assert.equal(plan(base({ remindersOn: 'false' })).length, 0);
  });

  test('never before day 1 and never after day 75', () => {
    const { plan } = gas();
    const future = plan(base({ startDate: add(TODAY, 3) })).map((e) => e.date);
    assert.deepEqual([...new Set(future)], [add(TODAY, 3), add(TODAY, 4), add(TODAY, 5), add(TODAY, 6)]);
    assert.equal(plan(base({ startDate: add(TODAY, -74) })).length, 2, 'today is day 75');
    assert.equal(plan(base({ startDate: add(TODAY, -75) })).length, 0, 'today is day 76');
  });
});

describe('Code.gs: calendar', () => {
  test('timed events in the "75 Steady" calendar with a popup at event time, tagged, with the day number in the title', async () => {
    const { g, sync, own } = gas();
    const r = await sync(base());
    assert.deepEqual([r.ok, r.created, r.removed], [true, 14, 0]);
    assert.equal(g.calendars.length, 1);
    assert.equal(g.calendars[0].name, '75 Steady');
    const evs = own();
    assert.equal(evs.length, 14);
    const first = evs.find((e) => e.raw.tags.steady75_kind === 'morning');
    assert.deepEqual(first.raw.reminders, [0]);
    assert.equal(first.raw.allDay, false);
    assert.equal(first.raw.end - first.raw.start, 15 * 60000);
    assert.equal(first.raw.start.getHours(), 8);
    assert.match(first.raw.description, /neonsesky\.github\.io\/steady/);
    assert.ok(!evs.some((e) => e.raw.title.includes('{day}')), 'placeholders filled');
    assert.ok(evs.some((e) => /\b1[1-7]\b/.test(e.raw.title)));
  });

  test('today\'s event whose time already passed is not created', async () => {
    const { sync } = gas(at(TODAY, 21));
    assert.equal((await sync(base())).created, 12);
  });

  test('foreign events survive; turning reminders off removes only ours; the daily refresh keeps things topped up', async () => {
    const { g, sync, own, key } = gas();
    await sync(base());
    g.calendars[0].createEvent('Dentist', new Date(at(TODAY, 14)), new Date(at(TODAY, 15)));
    assert.equal(g.calendars[0].events.length, 15);
    assert.equal((await sync(base({ remindersOn: false }))).removed, 14);
    assert.deepEqual(g.calendars[0].events.map((e) => e.raw.title), ['Dentist']);
    assert.equal(g.props.LAST_PAYLOAD, undefined);
    await sync(base());
    assert.ok(g.props.LAST_PAYLOAD);
    g.setNow(at(add(TODAY, 1), 1));
    const res = g.ctx.dailyCalendarRefresh();
    assert.deepEqual([res.created, res.removed], [2, 2], 'one more day in, yesterday\'s two gone');
    assert.equal(own().length, 14);
  });

  test('after day 75 the daily refresh deletes our events and stops', async () => {
    const { g, sync, own } = gas();
    const p = base({ startDate: add(TODAY, -70) });
    await sync(p);
    assert.equal(own().length, 2 * 5, 'days 71..75');
    g.setNow(at(add(TODAY, 5), 1)); // day 76
    const res = g.ctx.dailyCalendarRefresh();
    assert.equal(res.created, 0);
    assert.equal(own().length, 0);
  });

  test('titles rotate: no line repeats within the last 4 for its slot', async () => {
    const { g, sync, own } = gas();
    await sync(base());
    const titles = own().filter((e) => e.raw.tags.steady75_kind === 'morning').sort((a, b) => a.raw.start - b.raw.start).map((e) => e.raw.title.replace(/\d+/, '#'));
    for (let i = 4; i < titles.length; i++) assert.ok(!titles.slice(i - 4, i).includes(titles[i]));
    assert.ok(new Set(titles).size >= 4);
    for (const e of own()) assert.ok(e.raw.title.length <= 70, e.raw.title);
  });

  test('no exclamation marks or emoji in reminder copy', () => {
    const { g } = gas();
    const all = [...g.ctx.REMINDERS.morning, ...g.ctx.REMINDERS.evening];
    for (const l of all) { assert.ok(!l.includes('!'), l); assert.ok(!/\p{Extended_Pictographic}/u.test(l), l); }
  });
});
