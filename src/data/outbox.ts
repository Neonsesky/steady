import type { BodyEntry, Day, Habit, HabitLog, JournalEntry, Note, Workout } from 'src/core/types';
import type { DB } from './db';

export type Op =
  | { kind: 'habit'; row: Habit }
  | { kind: 'log'; row: HabitLog }
  | { kind: 'day'; row: Day }
  | { kind: 'workout'; row: Workout }
  | { kind: 'body'; row: BodyEntry }
  | { kind: 'journal'; row: JournalEntry }
  | { kind: 'note'; row: Note }
  | { kind: 'setting'; key: string; value: string };

export interface OutboxEntry { id: string; op: Op; queued_at: string }

/** One pending op per row: a newer write replaces the older one (the row is last-write-wins anyway). */
export function keyOf(op: Op): string {
  switch (op.kind) {
    case 'setting': return `setting:${op.key}`;
    case 'day':
    case 'journal': return `${op.kind}:${op.row.date}`;
    default: return `${op.kind}:${op.row.id}`;
  }
}

export class Outbox {
  private entries = new Map<string, OutboxEntry>();
  private chain: Promise<void> = Promise.resolve();
  constructor(private db: DB, private now: () => string = () => new Date().toISOString()) {}

  async load() {
    const saved = (await this.db.get<OutboxEntry[]>('outbox')) ?? [];
    this.entries = new Map(saved.map((e) => [e.id, e]));
  }
  all(): OutboxEntry[] { return [...this.entries.values()]; }
  get size() { return this.entries.size; }
  has(id: string) { return this.entries.has(id); }

  add(ops: Op[]): Promise<void> {
    for (const op of ops) {
      const id = keyOf(op);
      this.entries.delete(id); // re-insert at the end so ordering follows the latest write
      this.entries.set(id, { id, op, queued_at: this.now() });
    }
    return this.persist();
  }

  /** Remove sent entries, but only if no newer write for the same row arrived while they were in flight. */
  ack(sent: OutboxEntry[]): Promise<void> {
    for (const s of sent) {
      const cur = this.entries.get(s.id);
      if (cur && cur.queued_at === s.queued_at && cur.op === s.op) this.entries.delete(s.id);
    }
    return this.persist();
  }

  clear(): Promise<void> { this.entries.clear(); return this.persist(); }

  private persist(): Promise<void> {
    const snapshot = this.all();
    this.chain = this.chain.then(() => this.db.set('outbox', snapshot));
    return this.chain;
  }
}
