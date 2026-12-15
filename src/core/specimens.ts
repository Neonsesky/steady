/**
 * Specimens: which pressed species a day gives, and what has been collected so far.
 * Pure and deterministic. Copy (names, Latin, descriptions) lives in src/content/specimens.ts.
 */
import type { DayScore, ISODate } from './types';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'very-rare';
export type SpecimenKind = 'regular' | 'special' | 'ours';

/** Chapter pools, in display order. Detail and rarity escalate chapter by chapter. */
export const POOLS: Record<1 | 2 | 3 | 4 | 5, readonly string[]> = {
  1: ['bay', 'mint', 'sage', 'willow', 'lemon', 'clover'],
  2: ['fern', 'ginkgo', 'olive', 'eucalyptus', 'rosemary', 'lavender'],
  3: ['oak', 'maple', 'monstera', 'fig', 'ivy', 'birch'],
  4: ['cherry', 'pansy', 'cornflower', 'jasmine', 'chamomile', 'rose'],
  5: ['goldmaple', 'silverfern', 'desertrose', 'lotus', 'edelweiss', 'goldginkgo'],
};
const CHAPTER_RARITY: Record<number, Rarity> = { 1: 'common', 2: 'uncommon', 3: 'uncommon', 4: 'rare', 5: 'rare' };

/** Super rare, one fixed day each. */
export const SPECIALS: readonly { id: string; day: number }[] = [
  { id: 'sp-sprout', day: 1 },
  { id: 'sp-clover4', day: 7 },
  { id: 'sp-roots', day: 15 },
  { id: 'sp-moonflower', day: 21 },
  { id: 'sp-acorn', day: 30 },
  { id: 'sp-halfway', day: 38 },
  { id: 'sp-fiddlehead', day: 50 },
  { id: 'sp-rosehip', day: 60 },
  { id: 'sp-honesty', day: 66 },
  { id: 'sp-crown', day: 75 },
];

/**
 * "Just ours": very rare leaves that carry the couple's references. The slot list starts empty; the
 * bundled copy (src/content/specimens.ts `ours`) and the Sheet's Specimens tab fill it, and any row
 * whose id is not a built-in species becomes one. They sit on days that are not specials.
 */
export const OURS_SLOTS: readonly { id: string; day: number }[] = [];

export const REGULAR_IDS: readonly string[] = ([1, 2, 3, 4, 5] as const).flatMap((c) => POOLS[c]);
export const SPECIAL_IDS: readonly string[] = SPECIALS.map((s) => s.id);
export const BUILTIN_IDS: readonly string[] = [...REGULAR_IDS, ...SPECIAL_IDS];

export interface SlotDay { id: string; day: number }

export function chapterOf(day: number): 1 | 2 | 3 | 4 | 5 {
  return Math.min(5, Math.max(1, Math.ceil(day / 15))) as 1 | 2 | 3 | 4 | 5;
}

export function kindOf(id: string): SpecimenKind {
  return SPECIAL_IDS.includes(id) ? 'special' : REGULAR_IDS.includes(id) ? 'regular' : 'ours';
}

export function chapterOfSpecies(id: string): 1 | 2 | 3 | 4 | 5 | null {
  for (const c of [1, 2, 3, 4, 5] as const) if (POOLS[c].includes(id)) return c;
  return null;
}

export function rarityOf(id: string): Rarity {
  const c = chapterOfSpecies(id);
  return c ? CHAPTER_RARITY[c] : 'very-rare';
}

// ---------- seeded assignment ----------

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cache = new Map<string, string[]>();

/** 15 picks for one chapter: every species twice, three extras, shuffled so neighbours differ. */
function chapterSequence(chapter: 1 | 2 | 3 | 4 | 5, startDate: ISODate): string[] {
  const key = `${startDate}|${chapter}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const pool = [...POOLS[chapter]];
  for (let attempt = 0; attempt < 64; attempt++) {
    const rand = mulberry(hash(`${key}|${attempt}`));
    const extras = [...pool].sort(() => rand() - 0.5).slice(0, 3);
    const bag = [...pool, ...pool, ...extras];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    if (bag.every((s, i) => i === 0 || s !== bag[i - 1])) {
      cache.set(key, bag);
      return bag;
    }
  }
  // Deterministic fallback: rotate the pool, which can never repeat a neighbour.
  const bag = Array.from({ length: 15 }, (_, i) => pool[i % pool.length]);
  cache.set(key, bag);
  return bag;
}

const clampDay = (day: number) => Math.min(75, Math.max(1, Math.round(day)));

/** The common species of a day (its chapter's pool). Always defined, even on special days. */
export function regularForDay(day: number, startDate: ISODate): string {
  const d = clampDay(day);
  const c = chapterOf(d);
  return chapterSequence(c, startDate)[d - (c - 1) * 15 - 1];
}

/** The special or Just-ours leaf that lives on a day, if any. */
export function slotForDay(day: number, ours: readonly SlotDay[] = OURS_SLOTS): string | null {
  const d = clampDay(day);
  return SPECIALS.find((s) => s.day === d)?.id ?? ours.find((j) => j.day === d)?.id ?? null;
}

export function dayOfSlot(id: string, ours: readonly SlotDay[] = OURS_SLOTS): number | null {
  return SPECIALS.find((s) => s.id === id)?.day ?? ours.find((j) => j.id === id)?.day ?? null;
}

/** What day N gives: its special or Just-ours leaf on those days, otherwise the chapter pick. */
export function specimenForDay(day: number, startDate: ISODate, ours: readonly SlotDay[] = OURS_SLOTS): string {
  return slotForDay(day, ours) ?? regularForDay(day, startDate);
}

// ---------- collection ----------

export interface Collected {
  id: string;
  /** The pressed day it was collected on. */
  day: number;
  /** The day it belongs to. Differs from `day` when a special waited. */
  fromDay: number;
  kind: SpecimenKind;
  waited: boolean;
}

export interface Collection {
  /** Pressed day → specimens in display order (waiting specials first, then own special, then the common one). */
  byDay: Map<number, Collected[]>;
  found: Set<string>;
  /** Specials and Just-ours leaves whose day passed unpressed and are still waiting. */
  waiting: string[];
}

type DayLike = Pick<DayScore, 'dayIndex' | 'state' | 'graceUsed'>;
const PRESSED = new Set(['full', 'steady', 'gentle']);

/**
 * Collected = the day was pressed. A grace-covered day still gives its common species.
 * A special on a day that was not pressed waits and arrives on the next pressed day.
 */
export function collectSpecimens(days: readonly DayLike[], startDate: ISODate, ours: readonly SlotDay[] = OURS_SLOTS): Collection {
  const byDay = new Map<number, Collected[]>();
  const found = new Set<string>();
  let queue: { id: string; from: number }[] = [];
  const sorted = [...days].sort((a, b) => a.dayIndex - b.dayIndex);
  for (const d of sorted) {
    const n = d.dayIndex;
    if (n < 1 || n > 75) continue;
    const pressed = PRESSED.has(d.state);
    const covered = !pressed && d.graceUsed;
    const own = slotForDay(n, ours);
    if (pressed) {
      const list: Collected[] = queue.map((q) => ({ id: q.id, day: n, fromDay: q.from, kind: kindOf(q.id), waited: true }));
      queue = [];
      if (own) list.push({ id: own, day: n, fromDay: n, kind: kindOf(own), waited: false });
      list.push({ id: regularForDay(n, startDate), day: n, fromDay: n, kind: 'regular', waited: false });
      byDay.set(n, list);
      list.forEach((c) => found.add(c.id));
    } else if (covered) {
      const id = regularForDay(n, startDate);
      byDay.set(n, [{ id, day: n, fromDay: n, kind: 'regular', waited: false }]);
      found.add(id);
      if (own) queue.push({ id: own, from: n });
    } else if (own && d.state !== 'future' && d.state !== 'today') {
      queue.push({ id: own, from: n });
    }
  }
  return { byDay, found, waiting: queue.map((q) => q.id) };
}

// ---------- catalog (bundled copy + Sheet overrides) ----------

export interface SpecimenText { id: string; name: string; latin: string; description: string; /** Just-ours leaves only: the day they sit on. */ day?: number; /** Bundled placeholder copy, still Nirsh's to edit. */ draft?: boolean }
/** One row of the Sheet's Specimens tab. */
export interface SpecimenRow { id: string; day?: number | string; name?: string; latin?: string; description?: string }

export interface Specimen extends Omit<SpecimenText, 'day' | 'draft'> {
  kind: SpecimenKind;
  rarity: Rarity;
  chapter: 1 | 2 | 3 | 4 | 5 | null;
  /** The fixed day of a special or Just-ours leaf. Regular species have none. */
  day: number | null;
}

/**
 * Bundled text plus Sheet rows. A row with a built-in id replaces that species' text (blank cells keep
 * the bundled text). A row with any other id is a Just-ours leaf, placed on its `day` if that day is free.
 */
export function buildCatalog(base: readonly SpecimenText[], rows: readonly SpecimenRow[] = []): Specimen[] {
  const text = new Map(base.map((b) => [b.id, { ...b }]));
  const ours: { id: string; day: number }[] = [];
  const taken = new Set(SPECIALS.map((s) => s.day));
  const clean = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  for (const r of rows) {
    const id = clean(r.id);
    if (!id) continue;
    const prev = text.get(id);
    const merged: SpecimenText = {
      id,
      name: clean(r.name) || prev?.name || 'Just ours',
      latin: clean(r.latin) || prev?.latin || '',
      description: clean(r.description) || prev?.description || '',
    };
    text.set(id, merged);
    if (!BUILTIN_IDS.includes(id)) {
      const day = Math.round(Number(r.day));
      if (Number.isFinite(day) && day >= 1 && day <= 75 && !taken.has(day)) { taken.add(day); ours.push({ id, day }); }
    }
  }
  // Bundled Just-ours entries without a row still need a day: they carry it in `day` on the base list.
  for (const b of base) {
    const d = b.day;
    if (!BUILTIN_IDS.includes(b.id) && !ours.some((o) => o.id === b.id) && d && !taken.has(d)) { taken.add(d); ours.push({ id: b.id, day: d }); }
  }
  const out: Specimen[] = [];
  for (const id of BUILTIN_IDS) {
    const t = text.get(id);
    if (!t) continue;
    out.push({ id: t.id, name: t.name, latin: t.latin, description: t.description, kind: kindOf(id), rarity: rarityOf(id), chapter: chapterOfSpecies(id), day: dayOfSlot(id) });
  }
  for (const o of ours.sort((a, b) => a.day - b.day)) {
    const ot = text.get(o.id)!;
    out.push({ id: ot.id, name: ot.name, latin: ot.latin, description: ot.description, kind: 'ours', rarity: 'very-rare', chapter: null, day: o.day });
  }
  return out;
}

export function oursSlots(catalog: readonly Specimen[]): SlotDay[] {
  return catalog.filter((c) => c.kind === 'ours' && c.day).map((c) => ({ id: c.id, day: c.day as number }));
}

// ---------- notes from Nirsh ----------

/** The note for a pressed day: 15 per chapter, picked by the day's place in its chapter, so none repeats within one. */
export function loveNoteFor(day: number, notes: Record<1 | 2 | 3 | 4 | 5, readonly string[]>): string {
  const d = clampDay(day);
  const c = chapterOf(d);
  const list = notes[c];
  return list[(d - (c - 1) * 15 - 1) % list.length] ?? '';
}
