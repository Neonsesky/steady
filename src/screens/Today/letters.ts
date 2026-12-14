import { signal } from '@preact/signals';
import type { Letter } from 'src/core/types';

const KEY = 'steady-letters-seen';

function load(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Which letters she has opened. Device-only on purpose: reading a letter is not data worth syncing. */
export const seenLetters = signal<string[]>(load());

export function markSeen(id: string) {
  if (seenLetters.value.includes(id)) return;
  seenLetters.value = [...seenLetters.value, id];
  try {
    localStorage.setItem(KEY, JSON.stringify(seenLetters.value));
  } catch { /* private mode */ }
}

/** The one letter to surface on Today: a fresh comeback letter first, else the latest unlocked milestone she has not opened. */
export function pendingLetter(letters: Letter[], dayIndex: number, comebacks: number, comebackRecent: boolean): Letter | null {
  const seen = seenLetters.value;
  if (comebackRecent && comebacks > 0) {
    const c = letters.find((l) => l.kind === 'comeback' && l.comebackNumber === Math.min(3, comebacks) && !seen.includes(l.id));
    if (c) return c;
  }
  const open = letters
    .filter((l) => l.kind === 'milestone' && l.unlock_day >= 1 && l.unlock_day <= dayIndex && !seen.includes(l.id))
    .sort((a, b) => b.unlock_day - a.unlock_day);
  return open[0] ?? null;
}
