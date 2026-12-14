import { describe, expect, it } from 'vitest';
import { CSVError, fromCSV, parseRows, toCSV, type Tables } from 'src/data/csv';
import { cloneHabits } from 'src/core/defaults';
import { day, entry, log, workout } from './helpers';

const empty = (): Tables => ({ habits: [], logs: [], days: [], workouts: [], body: [], journal: [], notes: [] });

describe('csv', () => {
  it('round-trips every table, including awkward text', () => {
    const t = empty();
    t.habits = cloneHabits();
    t.logs = [{ ...log('2026-03-01', 'read', 'full', 12), note: 'He said "wow", then\nleft' }];
    t.days = [day('2026-03-01', { gentle: true, gentleReason: 'period', mood: 2, energy: null })];
    t.workouts = [workout('2026-03-01', { effort: null, routineId: 'r1' })];
    t.body = [{ id: 'b1', date: '2026-03-01', weightKg: 68.4, waistCm: null, hipsCm: null, chestCm: null, armCm: null, thighCm: null, note: '', updated_at: 'x', deleted: false }];
    t.journal = [entry('2026-03-01', { answer: 'Commas, "quotes" and\nnewlines', gratitude: ['a,b', '', 'c'] })];
    t.notes = [{ id: 'n1', text: 'Hi', from: 'Nirsh', created_at: 'x', dismissed: true, updated_at: 'x', deleted: false }];
    const back = fromCSV(toCSV(t));
    expect(back).toEqual(t);
  });
  it('writes one header per table in a stable order', () => {
    const out = toCSV(empty());
    expect(out.split('\n').filter((l) => l.startsWith('# '))).toEqual(['# habits', '# logs', '# days', '# workouts', '# body', '# journal', '# notes']);
  });
  it('defuses spreadsheet formulas in text and restores them on import', () => {
    const t = empty();
    t.logs = [{ ...log('2026-03-01', 'read', 'full'), note: '=HYPERLINK("http://x")' }];
    const csv = toCSV(t);
    expect(csv).toContain(`'=HYPERLINK`);
    expect(fromCSV(csv).logs![0].note).toBe('=HYPERLINK("http://x")');
  });
  it('keeps negative numbers and plain numeric strings intact', () => {
    const t = empty();
    t.body = [{ id: 'b', date: '2026-03-01', weightKg: -0.5, waistCm: 70, hipsCm: null, chestCm: null, armCm: null, thighCm: null, note: '-12', updated_at: 'x', deleted: false }];
    const b = fromCSV(toCSV(t)).body![0];
    expect(b.weightKg).toBe(-0.5);
    expect(b.note).toBe('-12');
  });
  it('parses CRLF files, a BOM and quoted newlines', () => {
    expect(parseRows('\uFEFFa,b\r\n"x\ny",2\r\n')).toEqual([['a', 'b'], ['x\ny', '2']]);
  });
  it('throws on a file that has no Steady tables, ignores unknown tables', () => {
    expect(() => fromCSV('hello,world\n1,2')).toThrow(CSVError);
    expect(() => fromCSV('')).toThrow(CSVError);
    const mixed = fromCSV('# secrets\nx\n1\n\n# notes\nid,text,from,created_at,dismissed,updated_at,deleted\nn,hi,N,c,false,u,false\n');
    expect(Object.keys(mixed)).toEqual(['notes']);
  });
  it('tolerates short rows', () => {
    const r = fromCSV('# logs\nid,date,habitId,value\n2026-03-01:sleep,2026-03-01,sleep,450\n');
    expect(r.logs![0]).toMatchObject({ value: 450, habitId: 'sleep' });
  });
});
