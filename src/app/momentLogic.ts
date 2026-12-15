import type { Progress } from 'src/core/types';
import { chapters } from 'src/content/chapters';

/** What she has already been shown. Device-local on purpose, like letters: a celebration is not data worth syncing. */
export interface Seen { seals: string[]; level: number; chapters: number[]; comebacks: number }

export type Moment =
  | { kind: 'comeback'; number: number }
  | { kind: 'chapter'; n: number }
  /** Day 75 pressed, or the first open after it. `seen.chapters` holds 5 once shown. */
  | { kind: 'finale' }
  | { kind: 'level'; level: number }
  /** Every seal earned since last time, in one sheet. */
  | { kind: 'seal'; ids: string[] };

const KEY = 'steady-moments';

export function loadSeen(): Seen | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (raw && Array.isArray(raw.seals) && Array.isArray(raw.chapters)) return raw as Seen;
  } catch { /* fall through */ }
  return null;
}

export function saveSeen(s: Seen) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ }
}

/** Chapters whose last day is behind us. The last chapter hands over to the finished view instead. */
export function completedChapters(dayIndex: number): number[] {
  return chapters.filter((c) => c.n < 5 && dayIndex > c.days[1]).map((c) => c.n);
}

const PRESSED = new Set(['full', 'steady', 'gentle']);
/** The book is complete: day 75 was pressed, or the 75 days are behind her. */
export function finaleDue(p: Progress): boolean {
  return p.finished || p.days.some((d) => d.dayIndex === 75 && PRESSED.has(d.state));
}

/** The state to treat as already seen: used the first time the app runs on a device, so old progress is not replayed. */
export function baseline(p: Progress): Seen {
  return {
    seals: p.seals.filter((s) => s.earned).map((s) => s.id),
    level: p.level,
    chapters: [...completedChapters(p.dayIndex), ...(finaleDue(p) ? [5] : [])],
    comebacks: p.days.filter((d) => d.comeback).length,
  };
}

/** Everything new since `seen`, in the order it should be shown. */
export function pendingMoments(p: Progress, seen: Seen): Moment[] {
  const out: Moment[] = [];
  const comebacks = p.days.filter((d) => d.comeback).length;
  if (comebacks > seen.comebacks) out.push({ kind: 'comeback', number: Math.min(3, comebacks) });
  for (const n of completedChapters(p.dayIndex)) if (!seen.chapters.includes(n)) out.push({ kind: 'chapter', n });
  if (finaleDue(p) && !seen.chapters.includes(5)) out.push({ kind: 'finale' });
  if (p.level > seen.level) out.push({ kind: 'level', level: p.level });
  const fresh = p.seals.filter((s) => s.earned && !seen.seals.includes(s.id)).map((s) => s.id);
  if (fresh.length) out.push({ kind: 'seal', ids: fresh });
  return out;
}

export function markShown(seen: Seen, m: Moment, p: Progress): Seen {
  switch (m.kind) {
    case 'comeback': return { ...seen, comebacks: p.days.filter((d) => d.comeback).length };
    case 'chapter': return { ...seen, chapters: [...seen.chapters, m.n] };
    case 'finale': return { ...seen, chapters: [...seen.chapters, 5] };
    case 'level': return { ...seen, level: Math.max(seen.level, m.level) };
    case 'seal': return { ...seen, seals: [...new Set([...seen.seals, ...m.ids])] };
  }
}
