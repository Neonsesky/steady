import type { BodyEntry, Day, Habit, HabitLog, JournalEntry, Note, Workout } from 'src/core/types';

export interface Tables {
  habits: Habit[]; logs: HabitLog[]; days: Day[]; workouts: Workout[]; body: BodyEntry[]; journal: JournalEntry[]; notes: Note[];
}
export const TABLE_NAMES = ['habits', 'logs', 'days', 'workouts', 'body', 'journal', 'notes'] as const;
export type TableName = (typeof TABLE_NAMES)[number];

const COLUMNS: Record<TableName, string[]> = {
  habits: ['id', 'name', 'icon', 'kind', 'unit', 'fullTarget', 'minTarget', 'fullLabel', 'minLabel', 'order', 'archived', 'gentleKeep', 'updated_at', 'deleted'],
  logs: ['id', 'date', 'habitId', 'value', 'level', 'note', 'updated_at', 'deleted'],
  days: ['date', 'gentle', 'gentleReason', 'focusDone', 'mood', 'energy', 'updated_at', 'deleted'],
  workouts: ['id', 'date', 'type', 'routineId', 'minutes', 'effort', 'note', 'updated_at', 'deleted'],
  body: ['id', 'date', 'weightKg', 'waistCm', 'hipsCm', 'chestCm', 'armCm', 'thighCm', 'note', 'updated_at', 'deleted'],
  journal: ['date', 'promptId', 'answer', 'gratitude', 'updated_at', 'deleted'],
  notes: ['id', 'text', 'from', 'created_at', 'dismissed', 'updated_at', 'deleted'],
};
const NUMERIC = new Set(['fullTarget', 'minTarget', 'order', 'value', 'minutes', 'effort', 'weightKg', 'waistCm', 'hipsCm', 'chestCm', 'armCm', 'thighCm', 'mood', 'energy']);
const BOOL = new Set(['archived', 'gentleKeep', 'deleted', 'gentle', 'focusDone', 'dismissed']);
const NULLABLE = new Set(['routineId', 'effort', 'weightKg', 'waistCm', 'hipsCm', 'chestCm', 'armCm', 'thighCm', 'mood', 'energy']);

function cell(v: unknown): string {
  if (v === null || v === undefined) return '';
  let s = Array.isArray(v) ? JSON.stringify(v) : String(v);
  // Neutralise spreadsheet formula injection on free text.
  if (/^[=+\-@\t\r]/.test(s) && typeof v === 'string' && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** One file, all tables: `# table` marker line, header row, data rows, blank line between tables. */
export function toCSV(t: Tables): string {
  const out: string[] = [];
  for (const name of TABLE_NAMES) {
    const cols = COLUMNS[name];
    out.push(`# ${name}`, cols.join(','));
    for (const row of t[name] as unknown as Record<string, unknown>[]) out.push(cols.map((c) => cell(row[c])).join(','));
    out.push('');
  }
  return out.join('\n');
}

/** RFC-4180 parser (quoted fields, doubled quotes, embedded newlines). */
export function parseRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = '', q = false, i = 0;
  const src = text.replace(/^\uFEFF/, '');
  for (; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '"') { if (src[i + 1] === '"') { field += '"'; i++; } else q = false; } else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field); field = '';
      rows.push(row); row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

export class CSVError extends Error {}

function revive(col: string, raw: string): unknown {
  if (raw.startsWith("'") && /^'[=+\-@\t\r]/.test(raw)) raw = raw.slice(1);
  if (col === 'gratitude') {
    try { const a = JSON.parse(raw); if (Array.isArray(a)) return [a[0] ?? '', a[1] ?? '', a[2] ?? '']; } catch { /* fall through */ }
    return ['', '', ''];
  }
  if (BOOL.has(col)) return raw === 'true';
  if (NUMERIC.has(col)) {
    if (raw === '' && NULLABLE.has(col)) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : NULLABLE.has(col) ? null : 0;
  }
  if (NULLABLE.has(col) && raw === '') return null;
  return raw;
}

/** Parse an exported file. Unknown tables are ignored; a file with no known table throws. */
export function fromCSV(text: string): Partial<Tables> {
  const rows = parseRows(text);
  const out: Record<string, unknown[]> = {};
  let table: TableName | null = null;
  let header: string[] | null = null;
  for (const r of rows) {
    if (r.length === 1 && r[0] === '') { table = null; header = null; continue; }
    if (r[0].startsWith('# ')) {
      const name = r[0].slice(2).trim() as TableName;
      table = (TABLE_NAMES as readonly string[]).includes(name) ? name : null;
      header = null;
      continue;
    }
    if (!table) continue;
    if (!header) { header = r; continue; }
    const obj: Record<string, unknown> = {};
    header.forEach((col, i) => { obj[col] = revive(col, r[i] ?? ''); });
    (out[table] ??= []).push(obj);
  }
  if (Object.keys(out).length === 0) throw new CSVError('This file has no Steady tables in it.');
  return out as Partial<Tables>;
}
