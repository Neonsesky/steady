import { computed, signal, type ReadonlySignal } from '@preact/signals';
import { DEFAULT_SETTINGS, SYNCED_SETTINGS, cloneHabits } from 'src/core/defaults';
import { today as realToday } from 'src/core/dates';
import { computeProgress, levelFor } from 'src/core/score';
import type { BodyEntry, Day, Habit, HabitLog, ISODate, JournalEntry, Letter, Level, Note, Progress, Settings, Workout } from 'src/core/types';
import { fromCSV, toCSV, type Tables } from './csv';
import { openDB, memoryDB, type DB } from './db';
import { buildDemo } from './demo';
import { Outbox, type Op } from './outbox';
import { backoffDelay, encodeSetting, mergeRows, mergeSettings, runSync, type PullData, type SyncState } from './sync';

export const SYNC_DEBOUNCE_MS = 1500;
export const SYNC_POLL_MS = 60000;

export interface StoreOptions {
  dbName?: string;
  /** Local calendar date provider (tests, demo time-travel). */
  today?: () => ISODate;
  /** ISO timestamp provider. */
  now?: () => string;
  autoSync?: boolean;
  fetch?: typeof fetch;
  /** In-memory demo: nothing persists, nothing syncs. */
  demo?: { day?: number };
  /** Bundled fallback letters when the Sheet has none. */
  fallbackLetters?: Letter[];
}

type Table = 'habits' | 'logs' | 'days' | 'workouts' | 'body' | 'journal' | 'notes';
interface UndoEntry { label: string; before: Partial<Record<Table, unknown[]>>; created: Partial<Record<Table, unknown[]>> }

export function createStore(opts: StoreOptions = {}) {
  const demo = opts.demo !== undefined;
  const now = opts.now ?? (() => new Date().toISOString());
  const db: DB = demo ? memoryDB() : openDB(opts.dbName ?? 'steady');
  const outbox = new Outbox(db, now);
  const realDay = opts.today ?? realToday;

  const habits = signal<Habit[]>(cloneHabits());
  const logs = signal<HabitLog[]>([]);
  const days = signal<Day[]>([]);
  const workouts = signal<Workout[]>([]);
  const body = signal<BodyEntry[]>([]);
  const journal = signal<JournalEntry[]>([]);
  const notes = signal<Note[]>([]);
  const letters = signal<Letter[]>(opts.fallbackLetters ?? []);
  const specimenRows = signal<NonNullable<PullData['specimens']>>([]);
  const settings = signal<Settings>({ ...DEFAULT_SETTINGS });
  const syncState = signal<SyncState>('off');
  const syncMessage = signal('');
  const pending = signal(0);
  const ready = signal(false);
  const today = signal<ISODate>(realDay());
  const undoEntry = signal<UndoEntry | null>(null);
  const canUndo = computed(() => undoEntry.value !== null);
  const undoLabel = computed(() => undoEntry.value?.label ?? '');

  const progress: ReadonlySignal<Progress> = computed(() =>
    computeProgress({
      habits: habits.value, logs: logs.value, days: days.value, workouts: workouts.value, journal: journal.value,
      startDate: settings.value.startDate, today: today.value,
    }),
  );
  const unreadNotes = computed(() => notes.value.filter((n) => !n.dismissed && !n.deleted));
  const todayDay = computed(() => days.value.find((d) => d.date === today.value && !d.deleted) ?? null);

  const tables = { habits, logs, days, workouts, body, journal, notes } as const;
  const keyFns: Record<Table, (r: never) => string> = {
    habits: (r: Habit) => r.id, logs: (r: HabitLog) => r.id, days: (r: Day) => r.date, workouts: (r: Workout) => r.id,
    body: (r: BodyEntry) => r.id, journal: (r: JournalEntry) => r.date, notes: (r: Note) => r.id,
  } as never;
  const kindOf: Record<Table, Op['kind']> = { habits: 'habit', logs: 'log', days: 'day', workouts: 'workout', body: 'body', journal: 'journal', notes: 'note' };
  const rowKey = (t: Table, r: unknown) => (keyFns[t] as (r: unknown) => string)(r);

  async function persist(...ts: Table[]) {
    if (demo) return;
    await Promise.all(ts.map((t) => db.set(t, tables[t].value)));
  }
  async function persistSettings() { if (!demo) await db.set('settings', settings.value); }

  /** Upsert rows into a table, stamping updated_at, persisting and queueing them. Returns undo info. */
  async function write<T extends { updated_at: string }>(t: Table, rows: T[], entry?: UndoEntry): Promise<void> {
    const sig = tables[t] as unknown as { value: T[] };
    const stamp = now();
    const next = [...sig.value];
    for (const r of rows) {
      const row = { ...r, updated_at: stamp };
      const k = rowKey(t, row);
      const i = next.findIndex((x) => rowKey(t, x) === k);
      if (entry) {
        if (i >= 0) (entry.before[t] ??= []).push(next[i]);
        else (entry.created[t] ??= []).push(row);
      }
      if (i >= 0) next[i] = row; else next.push(row);
    }
    sig.value = next;
    await persist(t);
    if (!demo) {
      await outbox.add(rows.map((r) => {
        const k = rowKey(t, r);
        const row = next.find((x) => rowKey(t, x) === k)!;
        return { kind: kindOf[t], row } as unknown as Op;
      }));
      pending.value = outbox.size;
      scheduleSync();
    }
  }

  function startUndo(label: string): UndoEntry { return { label, before: {}, created: {} }; }
  function commit(e: UndoEntry) { undoEntry.value = e; }

  // ---------- init ----------
  async function init() {
    if (demo) {
      const d = buildDemo(realDay(), opts.demo?.day ?? 38);
      habits.value = d.habits; logs.value = d.logs; days.value = d.days; workouts.value = d.workouts;
      body.value = d.body; journal.value = d.journal; notes.value = d.notes; settings.value = d.settings;
      today.value = d.today;
      syncState.value = 'off';
      ready.value = true;
      return;
    }
    await outbox.load();
    pending.value = outbox.size;
    for (const t of Object.keys(tables) as Table[]) {
      const saved = await db.get<unknown[]>(t);
      if (saved) (tables[t] as unknown as { value: unknown[] }).value = saved;
    }
    const saved = await db.get<Settings>('settings');
    if (saved) settings.value = { ...DEFAULT_SETTINGS, ...saved };
    const sl = await db.get<Letter[]>('letters');
    if (sl?.length) letters.value = sl;
    const ss = await db.get<NonNullable<PullData['specimens']>>('specimens');
    if (ss?.length) specimenRows.value = ss;
    today.value = realDay();
    syncState.value = hasConn() ? 'idle' : 'off';
    ready.value = true;
    if (hasConn() && opts.autoSync !== false) scheduleSync(0);
  }

  // ---------- actions ----------
  async function logHabit(date: ISODate, habitId: string, value: number, level?: Level) {
    const h = habits.value.find((x) => x.id === habitId);
    if (!h) return;
    const lv = levelFor(h, value, level);
    const prev = logs.value.find((l) => l.id === `${date}:${habitId}` && !l.deleted);
    if (prev && prev.value === value && prev.level === lv) return;
    const e = startUndo(`${h.name} updated`);
    await write<HabitLog>('logs', [{ id: `${date}:${habitId}`, date, habitId, value, level: lv, note: prev?.note ?? '', updated_at: '', deleted: false }], e);
    commit(e);
  }

  async function setGentle(date: ISODate, gentle: boolean, reason: Day['gentleReason'] = gentle ? 'low' : '') {
    const prev = days.value.find((d) => d.date === date);
    const e = startUndo(gentle ? 'Gentle day on' : 'Gentle day off');
    await write<Day>('days', [{ ...(prev ?? { date, focusDone: false, mood: null, energy: null }), date, gentle, gentleReason: gentle ? reason : '', updated_at: '', deleted: false } as Day], e);
    commit(e);
  }

  async function setFocusDone(date: ISODate, done: boolean) {
    const prev = days.value.find((d) => d.date === date);
    await write<Day>('days', [{ gentle: false, gentleReason: '', mood: null, energy: null, ...(prev ?? {}), date, focusDone: done, updated_at: '', deleted: false } as Day]);
  }

  /** Mood and energy for a day (1..5 or null). Leaves gentle/focus untouched. */
  async function setMood(date: ISODate, patch: { mood?: Day['mood']; energy?: Day['energy'] }) {
    const prev = days.value.find((d) => d.date === date && !d.deleted);
    await write<Day>('days', [{ gentle: false, gentleReason: '', focusDone: false, mood: null, energy: null, ...(prev ?? {}), ...patch, date, updated_at: '', deleted: false } as Day]);
  }

  async function saveWorkout(w: Omit<Workout, 'updated_at' | 'deleted'> & Partial<Pick<Workout, 'deleted'>>) {
    const e = startUndo(w.deleted ? 'Workout removed' : 'Workout saved');
    await write<Workout>('workouts', [{ ...w, deleted: w.deleted ?? false, updated_at: '' }], e);
    commit(e);
  }
  async function saveBody(b: Omit<BodyEntry, 'updated_at' | 'deleted'> & Partial<Pick<BodyEntry, 'deleted'>>) {
    const e = startUndo(b.deleted ? 'Measurement removed' : 'Measurement saved');
    await write<BodyEntry>('body', [{ ...b, deleted: b.deleted ?? false, updated_at: '' }], e);
    commit(e);
  }
  async function saveJournal(j: Omit<JournalEntry, 'updated_at' | 'deleted'>) {
    const e = startUndo('Entry saved');
    await write<JournalEntry>('journal', [{ ...j, deleted: false, updated_at: '' }], e);
    commit(e);
  }
  async function saveHabit(h: Habit) {
    const e = startUndo('Habit saved');
    await write<Habit>('habits', [{ ...h, updated_at: '' }], e);
    commit(e);
  }
  async function dismissNote(id: string) {
    const n = notes.value.find((x) => x.id === id);
    if (!n || n.dismissed) return;
    await write<Note>('notes', [{ ...n, dismissed: true }]);
  }

  async function updateSettings(patch: Partial<Settings>) {
    const next = { ...settings.value, ...patch };
    settings.value = next;
    await persistSettings();
    if (!demo) {
      const ops: Op[] = (SYNCED_SETTINGS as readonly string[])
        .filter((k) => k in patch)
        .map((k) => ({ kind: 'setting', key: k, value: encodeSetting(next[k as keyof Settings]) }));
      if (ops.length) { await outbox.add(ops); pending.value = outbox.size; scheduleSync(); }
      if ('syncUrl' in patch || 'syncKey' in patch) {
        syncState.value = hasConn() ? 'idle' : 'off';
        if (hasConn()) scheduleSync(0);
      }
    }
  }

  /** Undo stack of one: restores what the last action overwrote, removes what it created. */
  async function undo(): Promise<string | null> {
    const e = undoEntry.value;
    if (!e) return null;
    undoEntry.value = null;
    for (const t of Object.keys(e.before) as Table[]) await write(t, e.before[t] as { updated_at: string }[]);
    for (const t of Object.keys(e.created) as Table[]) {
      const rows = (e.created[t] as Record<string, unknown>[]).map((r) => ('deleted' in r ? { ...r, deleted: true } : r));
      await write(t, rows as { updated_at: string }[]);
    }
    return e.label;
  }

  // ---------- CSV ----------
  function exportCSV(): string {
    return toCSV({ habits: habits.value, logs: logs.value, days: days.value, workouts: workouts.value, body: body.value, journal: journal.value, notes: notes.value });
  }
  /** Merge an exported file. Rows go through the normal write path (LWW on updated_at, queued for sync). */
  async function importCSV(text: string): Promise<Record<string, number>> {
    const data = fromCSV(text) as Partial<Tables>;
    const counts: Record<string, number> = {};
    const stamp = now();
    for (const t of Object.keys(tables) as Table[]) {
      const rows = (data[t] ?? []) as { updated_at: string }[];
      if (!rows.length) continue;
      const cur = new Map((tables[t].value as unknown[]).map((r) => [rowKey(t, r), r as { updated_at: string }]));
      const take = rows.filter((r) => { const c = cur.get(rowKey(t, r)); return !c || r.updated_at >= c.updated_at; });
      for (const r of take) r.updated_at = r.updated_at || stamp;
      const sig = tables[t] as unknown as { value: { updated_at: string }[] };
      const map = new Map(sig.value.map((r) => [rowKey(t, r), r]));
      for (const r of take) map.set(rowKey(t, r), r);
      sig.value = [...map.values()];
      await persist(t);
      if (!demo) await outbox.add(take.map((row) => ({ kind: kindOf[t], row }) as unknown as Op));
      counts[t] = take.length;
    }
    if (!demo) { pending.value = outbox.size; scheduleSync(); }
    return counts;
  }

  // ---------- sync ----------
  const hasConn = () => !demo && settings.value.syncUrl !== '' && settings.value.syncKey !== '';
  let timer: ReturnType<typeof setTimeout> | null = null;
  let running: Promise<void> | null = null;
  let failures = 0;

  function scheduleSync(ms = SYNC_DEBOUNCE_MS) {
    if (!hasConn() || opts.autoSync === false) return;
    if (syncState.value === 'unauthorized') return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { timer = null; void syncNow(); }, ms);
  }

  async function syncNow(): Promise<SyncState> {
    if (!hasConn()) { syncState.value = 'off'; return 'off'; }
    if (running) { await running; return syncState.value; }
    running = (async () => {
      syncState.value = 'syncing';
      const s = settings.value;
      const out = await runSync({ url: s.syncUrl, key: s.syncKey, fetch: opts.fetch }, outbox, s.lastSyncAt);
      pending.value = outbox.size;
      if (out.state !== 'idle' || !out.pulled) {
        syncState.value = out.state;
        syncMessage.value = out.message ?? '';
        failures++;
        if (out.state === 'offline' || out.state === 'error' || out.state === 'locked') scheduleSync(backoffDelay(failures));
        return;
      }
      failures = 0;
      const p = out.pulled;
      const pend = (kind: Op['kind']) => (k: string) => outbox.has(`${kind}:${k}`);
      habits.value = mergeRows(habits.value, p.habits, (r) => r.id, pend('habit'));
      logs.value = mergeRows(logs.value, p.logs, (r) => r.id, pend('log'));
      days.value = mergeRows(days.value, p.days, (r) => r.date, pend('day'));
      workouts.value = mergeRows(workouts.value, p.workouts, (r) => r.id, pend('workout'));
      body.value = mergeRows(body.value, p.body, (r) => r.id, pend('body'));
      journal.value = mergeRows(journal.value, p.journal, (r) => r.date, pend('journal'));
      notes.value = mergeRows(notes.value, p.notes, (r) => r.id, pend('note'));
      if (p.letters?.length) { letters.value = p.letters; await db.set('letters', p.letters); }
      if (p.specimens?.length) { specimenRows.value = p.specimens; await db.set('specimens', p.specimens); }
      const pulledSettings = p.settings ? Object.fromEntries(Object.entries(p.settings).filter(([k]) => !outbox.has(`setting:${k}`))) : undefined;
      settings.value = { ...mergeSettings(settings.value, pulledSettings), lastSyncAt: p.server_time };
      await persist('habits', 'logs', 'days', 'workouts', 'body', 'journal', 'notes');
      await persistSettings();
      syncState.value = 'idle';
      syncMessage.value = '';
    })().finally(() => { running = null; });
    await running;
    return syncState.value;
  }

  /** Browser wiring: retry on `online`, poll every 60 s while visible, refresh "today" when the tab returns. */
  function startAutoSync(): () => void {
    if (demo || typeof window === 'undefined') return () => {};
    const onOnline = () => scheduleSync(0);
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      today.value = realDay();
      scheduleSync(0);
    };
    const poll = setInterval(() => {
      if (document.visibilityState === 'visible' && syncState.value !== 'unauthorized') scheduleSync(0);
    }, SYNC_POLL_MS);
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(poll); window.removeEventListener('online', onOnline); document.removeEventListener('visibilitychange', onVisible); };
  }

  /** Wipe local data (Settings → reset). Sync connection is kept. */
  async function resetLocal() {
    for (const t of Object.keys(tables) as Table[]) (tables[t] as unknown as { value: unknown[] }).value = t === 'habits' ? cloneHabits() : [];
    const { syncUrl, syncKey } = settings.value;
    settings.value = { ...DEFAULT_SETTINGS, syncUrl, syncKey };
    undoEntry.value = null;
    if (!demo) {
      await outbox.clear(); pending.value = 0;
      for (const k of await db.keys()) if (k !== 'outbox') await db.del(k);
      await persistSettings();
    }
  }

  return {
    habits, logs, days, workouts, body, journal, notes, letters, specimenRows, settings, progress, syncState, syncMessage, pending, ready,
    today, todayDay, unreadNotes, canUndo, undoLabel,
    init, logHabit, setGentle, setFocusDone, setMood, saveWorkout, saveBody, saveJournal, saveHabit, dismissNote, updateSettings,
    undo, exportCSV, importCSV, syncNow, startAutoSync, resetLocal, db, outbox, isDemo: demo,
  };
}

export type Store = ReturnType<typeof createStore>;

/** App singleton. `?demo=1[&day=N]` gives the in-memory day-38 profile. */
export function createAppStore(search = typeof location !== 'undefined' ? location.search : ''): Store {
  const q = new URLSearchParams(search);
  if (q.get('demo') === '1') {
    const n = Number(q.get('day'));
    return createStore({ demo: { day: Number.isFinite(n) && n >= 1 ? Math.min(76, n) : 38 } });
  }
  return createStore({});
}
