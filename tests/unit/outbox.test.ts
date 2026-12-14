import { beforeEach, describe, expect, it } from 'vitest';
import { memoryDB } from 'src/data/db';
import { Outbox, keyOf, type Op } from 'src/data/outbox';
import { day, entry, log } from './helpers';

let n = 0;
const clock = () => `2026-03-01T00:00:${String(++n).padStart(2, '0')}.000Z`;
let db = memoryDB();
beforeEach(() => { db = memoryDB(); n = 0; });

describe('outbox', () => {
  it('keys ops per row: logs by id, days and journal by date, settings by key', () => {
    expect(keyOf({ kind: 'log', row: log('2026-03-01', 'sleep', 'full') })).toBe('log:2026-03-01:sleep');
    expect(keyOf({ kind: 'day', row: day('2026-03-01') })).toBe('day:2026-03-01');
    expect(keyOf({ kind: 'journal', row: entry('2026-03-01') })).toBe('journal:2026-03-01');
    expect(keyOf({ kind: 'setting', key: 'name', value: 'S' })).toBe('setting:name');
  });
  it('a newer write to the same row replaces the older one', async () => {
    const ob = new Outbox(db, clock);
    await ob.add([{ kind: 'log', row: log('2026-03-01', 'water', 'min', 1500) }]);
    await ob.add([{ kind: 'log', row: log('2026-03-01', 'water', 'full', 2600) }]);
    expect(ob.size).toBe(1);
    expect((ob.all()[0].op as Extract<Op, { kind: 'log' }>).row.value).toBe(2600);
  });
  it('persists and reloads', async () => {
    const a = new Outbox(db, clock);
    await a.add([{ kind: 'setting', key: 'name', value: 'Shady' }, { kind: 'day', row: day('2026-03-02') }]);
    const b = new Outbox(db, clock);
    await b.load();
    expect(b.all().map((e) => e.id)).toEqual(['setting:name', 'day:2026-03-02']);
  });
  it('ack removes sent entries', async () => {
    const ob = new Outbox(db, clock);
    await ob.add([{ kind: 'setting', key: 'a', value: '1' }, { kind: 'setting', key: 'b', value: '2' }]);
    await ob.ack(ob.all().slice(0, 1));
    expect(ob.all().map((e) => e.id)).toEqual(['setting:b']);
  });
  it('ack keeps an entry that was rewritten while its old version was in flight', async () => {
    const ob = new Outbox(db, clock);
    await ob.add([{ kind: 'setting', key: 'name', value: 'old' }]);
    const inFlight = ob.all();
    await ob.add([{ kind: 'setting', key: 'name', value: 'new' }]);
    await ob.ack(inFlight);
    expect(ob.size).toBe(1);
    expect((ob.all()[0].op as { value: string }).value).toBe('new');
  });
});
