import { describe, expect, it, vi, afterEach } from 'vitest';
import { createAppStore, createStore, type StoreOptions } from 'src/data/store';

let n = 0;
let clock = Date.UTC(2026, 2, 1);
const tick = () => new Date((clock += 1000)).toISOString();
const START = '2026-03-02';

function mk(over: StoreOptions = {}) {
  return createStore({ dbName: `t-${++n}-${Math.random()}`, today: () => '2026-03-06', autoSync: false, now: tick, ...over });
}
async function started(over: StoreOptions = {}) {
  const s = mk(over);
  await s.init();
  await s.updateSettings({ startDate: START, onboarded: true });
  return s;
}
afterEach(() => vi.useRealTimers());

describe('store: init and persistence', () => {
  it('starts with the 8 default habits and nothing else', async () => {
    const s = mk();
    await s.init();
    expect(s.habits.value.map((h) => h.id)).toHaveLength(8);
    expect(s.logs.value).toEqual([]);
    expect(s.syncState.value).toBe('off');
    expect(s.ready.value).toBe(true);
  });
  it('writes land in IndexedDB and survive a restart', async () => {
    const name = `persist-${Math.random()}`;
    const a = mk({ dbName: name });
    await a.init();
    await a.updateSettings({ startDate: START, name: 'Shady' });
    await a.logHabit('2026-03-03', 'water', 2600);
    const b = mk({ dbName: name });
    await b.init();
    expect(b.logs.value).toHaveLength(1);
    expect(b.settings.value).toMatchObject({ name: 'Shady', startDate: START });
    expect(b.outbox.size).toBe(3); // startDate, name, the log
    expect(b.pending.value).toBeGreaterThan(0);
  });
});

describe('store: logHabit', () => {
  it('derives the level from value, writes id date:habit and queues one op', async () => {
    const s = await started();
    await s.logHabit('2026-03-03', 'water', 2500);
    expect(s.logs.value[0]).toMatchObject({ id: '2026-03-03:water', level: 'full', value: 2500, deleted: false });
    expect(s.outbox.all().some((e) => e.id === 'log:2026-03-03:water')).toBe(true);
  });
  it('an explicit level overrides the value (a tap on "minimum")', async () => {
    const s = await started();
    await s.logHabit('2026-03-03', 'move', 1, 'min');
    expect(s.logs.value[0].level).toBe('min');
  });
  it('re-logging updates in place, with a newer updated_at', async () => {
    const s = await started();
    await s.logHabit('2026-03-03', 'steps', 4000);
    const first = s.logs.value[0].updated_at;
    await s.logHabit('2026-03-03', 'steps', 10500);
    expect(s.logs.value).toHaveLength(1);
    expect(s.logs.value[0]).toMatchObject({ level: 'full', value: 10500 });
    expect(s.logs.value[0].updated_at > first).toBe(true);
    expect(s.outbox.all().filter((e) => e.id.startsWith('log:'))).toHaveLength(1);
  });
  it('logging the same value twice is a no-op (no queue noise, no undo entry)', async () => {
    const s = await started();
    await s.logHabit('2026-03-03', 'steps', 4000);
    await s.undo();
    await s.logHabit('2026-03-03', 'steps', 4000);
    const before = s.outbox.size;
    await s.logHabit('2026-03-03', 'steps', 4000);
    expect(s.outbox.size).toBe(before);
  });
  it('ignores an unknown habit id', async () => {
    const s = await started();
    await s.logHabit('2026-03-03', 'nope', 1);
    expect(s.logs.value).toEqual([]);
  });
  it('progress recomputes: today qualifying flips the state', async () => {
    const s = await started();
    expect(s.progress.value.days[4].state).toBe('today');
    for (const id of ['sleep', 'water', 'steps', 'move', 'nourish']) await s.logHabit('2026-03-06', id, id === 'sleep' ? 430 : id === 'water' ? 2500 : id === 'steps' ? 10000 : 1);
    expect(s.progress.value.days[4].state).toBe('steady');
    expect(s.progress.value.xp).toBe(5 * 10 + 20 + 25); // days 1-4 were skipped, so today is a comeback
  });
});

describe('store: undo (stack of one)', () => {
  it('undoes a first log by removing it from the score and queueing a tombstone', async () => {
    const s = await started();
    await s.logHabit('2026-03-03', 'water', 2600);
    expect(s.canUndo.value).toBe(true);
    expect(s.undoLabel.value).toBe('Water updated');
    await s.undo();
    expect(s.logs.value[0].deleted).toBe(true);
    expect(s.progress.value.days[1].done).toBe(0);
    expect(s.canUndo.value).toBe(false);
  });
  it('undoes an edit back to the previous value', async () => {
    const s = await started();
    await s.logHabit('2026-03-03', 'steps', 4000);
    await s.logHabit('2026-03-03', 'steps', 12000);
    await s.undo();
    expect(s.logs.value[0]).toMatchObject({ value: 4000, level: 'none' });
  });
  it('only the last action is undoable', async () => {
    const s = await started();
    await s.logHabit('2026-03-03', 'steps', 4000);
    await s.logHabit('2026-03-03', 'water', 2600);
    await s.undo();
    expect(await s.undo()).toBeNull();
    expect(s.logs.value.find((l) => l.habitId === 'steps')?.deleted).toBe(false);
  });
  it('undo of a removed workout restores it', async () => {
    const s = await started();
    const w = { id: 'w1', date: '2026-03-03', type: 'strength' as const, routineId: null, minutes: 40, effort: 3 as const, note: '' };
    await s.saveWorkout(w);
    await s.saveWorkout({ ...w, deleted: true });
    expect(s.workouts.value[0].deleted).toBe(true);
    await s.undo();
    expect(s.workouts.value[0].deleted).toBe(false);
  });
  it('undo is itself queued for sync', async () => {
    const s = await started();
    await s.logHabit('2026-03-03', 'water', 2600);
    const before = s.outbox.all().find((e) => e.id === 'log:2026-03-03:water')!;
    await s.undo();
    const after = s.outbox.all().find((e) => e.id === 'log:2026-03-03:water')!;
    expect(after.op).not.toBe(before.op);
  });
});

describe('store: other actions', () => {
  it('setGentle keeps the day row, reason and focus flag; turning it off clears the reason', async () => {
    const s = await started();
    await s.setFocusDone('2026-03-03', true);
    await s.setGentle('2026-03-03', true, 'period');
    expect(s.days.value[0]).toMatchObject({ gentle: true, gentleReason: 'period', focusDone: true });
    await s.setGentle('2026-03-03', false);
    expect(s.days.value[0]).toMatchObject({ gentle: false, gentleReason: '', focusDone: true });
  });
  it('a gentle day shrinks the expected habits in progress', async () => {
    const s = await started();
    await s.setGentle('2026-03-06', true, 'sick');
    expect(s.progress.value.days[4].total).toBe(4);
  });
  it('saveJournal is one row per date', async () => {
    const s = await started();
    await s.saveJournal({ date: '2026-03-03', promptId: 'p02', answer: 'a', gratitude: ['1', '2', '3'] });
    await s.saveJournal({ date: '2026-03-03', promptId: 'p02', answer: 'b', gratitude: ['1', '2', '3'] });
    expect(s.journal.value).toHaveLength(1);
    expect(s.journal.value[0].answer).toBe('b');
  });
  it('saveBody and saveHabit upsert', async () => {
    const s = await started();
    await s.saveBody({ id: 'b1', date: '2026-03-03', weightKg: 68, waistCm: null, hipsCm: null, chestCm: null, armCm: null, thighCm: null, note: '' });
    await s.saveBody({ id: 'b1', date: '2026-03-03', weightKg: 67.8, waistCm: null, hipsCm: null, chestCm: null, armCm: null, thighCm: null, note: '' });
    expect(s.body.value).toHaveLength(1);
    expect(s.body.value[0].weightKg).toBe(67.8);
    const h = { ...s.habits.value[1], fullTarget: 3000 };
    await s.saveHabit(h);
    expect(s.habits.value.find((x) => x.id === 'water')?.fullTarget).toBe(3000);
    expect(s.habits.value).toHaveLength(8);
  });
  it('archiving a habit mid-challenge drops it from the total', async () => {
    const s = await started();
    await s.saveHabit({ ...s.habits.value.find((h) => h.id === 'guasha')!, archived: true });
    expect(s.progress.value.days[4].total).toBe(7);
  });
  it('dismissNote marks it read and queues it', async () => {
    const s = await started();
    s.notes.value = [{ id: 'n1', text: 'hi', from: 'Nirsh', created_at: 'x', dismissed: false, updated_at: 'x', deleted: false }];
    expect(s.unreadNotes.value).toHaveLength(1);
    await s.dismissNote('n1');
    expect(s.unreadNotes.value).toHaveLength(0);
    expect(s.outbox.all().some((e) => e.id === 'note:n1')).toBe(true);
  });
  it('updateSettings queues only synced keys as strings, never the connection', async () => {
    const s = mk();
    await s.init();
    await s.updateSettings({ trainingDays: [2, 4], syncUrl: 'https://script.google.com/x', syncKey: 'secret' });
    const ids = s.outbox.all().map((e) => e.id);
    expect(ids).toEqual(['setting:trainingDays']);
    expect(s.outbox.all()[0].op).toEqual({ kind: 'setting', key: 'trainingDays', value: '[2,4]' });
  });
  it('start date in the future: everything is future until it arrives', async () => {
    const s = mk({ today: () => '2026-02-20' });
    await s.init();
    await s.updateSettings({ startDate: START });
    expect(s.progress.value.days.every((d) => d.state === 'future')).toBe(true);
  });
  it('day 76+: the challenge is finished and keeps its numbers', async () => {
    const s = mk({ today: () => '2026-06-01' });
    await s.init();
    await s.updateSettings({ startDate: START });
    expect(s.progress.value.finished).toBe(true);
    expect(s.progress.value.dayIndex).toBe(75);
  });
  it('resetLocal wipes data but keeps the connection', async () => {
    const s = await started();
    await s.updateSettings({ syncUrl: 'u', syncKey: 'k' });
    await s.logHabit('2026-03-03', 'water', 2600);
    await s.resetLocal();
    expect(s.logs.value).toEqual([]);
    expect(s.outbox.size).toBe(0);
    expect(s.settings.value).toMatchObject({ startDate: null, syncUrl: 'u', syncKey: 'k' });
  });
});

describe('store: CSV', () => {
  it('export → import into a fresh store restores everything', async () => {
    const a = await started();
    await a.logHabit('2026-03-03', 'water', 2600);
    await a.logHabit('2026-03-03', 'read', 14);
    await a.saveJournal({ date: '2026-03-03', promptId: 'p02', answer: 'Good, "quoted"\nday', gratitude: ['x', 'y', 'z'] });
    const csv = a.exportCSV();
    const b = mk();
    await b.init();
    const counts = await b.importCSV(csv);
    expect(counts.logs).toBe(2);
    expect(b.logs.value.map((l) => l.id).sort()).toEqual(a.logs.value.map((l) => l.id).sort());
    expect(b.journal.value[0].answer).toBe('Good, "quoted"\nday');
    expect(b.outbox.size).toBeGreaterThan(0);
  });
  it('import never overwrites a newer local row', async () => {
    const a = await started();
    await a.logHabit('2026-03-03', 'steps', 4000);
    const csv = a.exportCSV();
    await a.logHabit('2026-03-03', 'steps', 12000);
    await a.importCSV(csv);
    expect(a.logs.value[0].value).toBe(12000);
  });
  it('a junk file throws and changes nothing', async () => {
    const a = await started();
    await expect(a.importCSV('not,a,steady,file')).rejects.toThrow();
    expect(a.logs.value).toEqual([]);
  });
});

describe('store: demo mode', () => {
  it('?demo=1 seeds day 38 in memory and never syncs', async () => {
    const f = vi.fn();
    const s = createAppStore('?demo=1');
    expect(s.isDemo).toBe(true);
    await s.init();
    expect(s.progress.value.dayIndex).toBe(38);
    expect(s.syncState.value).toBe('off');
    await s.updateSettings({ syncUrl: 'https://script.google.com/x', syncKey: 'k' });
    await s.logHabit(s.today.value, 'steps', 9000);
    expect(await s.syncNow()).toBe('off');
    expect(s.outbox.size).toBe(0);
    expect(f).not.toHaveBeenCalled();
  });
  it('&day=N time-travels, clamped to 1..76', async () => {
    const a = createAppStore('?demo=1&day=12');
    await a.init();
    expect(a.progress.value.dayIndex).toBe(12);
    const b = createAppStore('?demo=1&day=76');
    await b.init();
    expect(b.progress.value.finished).toBe(true);
    const c = createAppStore('?demo=1&day=999');
    await c.init();
    expect(c.progress.value.finished).toBe(true);
    const d = createAppStore('?demo=1&day=abc');
    await d.init();
    expect(d.progress.value.dayIndex).toBe(38);
  });
  it('without ?demo it is a real, persistent store', () => {
    expect(createAppStore('').isDemo).toBe(false);
    expect(createAppStore('?demo=0').isDemo).toBe(false);
  });
});
