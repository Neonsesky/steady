import { describe, expect, it } from 'vitest';
import {
  BUILTIN_IDS, POOLS, loveNoteFor, SPECIALS, buildCatalog, chapterOf, collectSpecimens, kindOf, oursSlots, rarityOf, regularForDay, slotForDay, specimenForDay,
} from 'src/core/specimens';
import { specimens as bundled, ours as bundledOurs } from 'src/content/specimens';
import { loveNotes } from 'src/content/loveNotes';
import type { DayState } from 'src/core/types';

const START = '2026-10-01';
const OURS = [{ id: 'lily', day: 12 }, { id: 'mercedes', day: 27 }];
const mk = (states: Record<number, DayState>, last = 40, grace: number[] = []) =>
  Array.from({ length: last }, (_, i) => ({ dayIndex: i + 1, state: states[i + 1] ?? ('steady' as DayState), graceUsed: grace.includes(i + 1) }));

describe('specimenForDay', () => {
  it('is deterministic', () => {
    for (let d = 1; d <= 75; d++) expect(specimenForDay(d, START)).toBe(specimenForDay(d, START));
  });

  it('every pool species appears at least twice per chapter, and neighbours differ, for many start dates', () => {
    for (let k = 0; k < 40; k++) {
      const start = `2026-${String(1 + (k % 12)).padStart(2, '0')}-${String(1 + (k % 28)).padStart(2, '0')}`;
      for (const c of [1, 2, 3, 4, 5] as const) {
        const picks = Array.from({ length: 15 }, (_, i) => regularForDay((c - 1) * 15 + i + 1, start));
        for (const id of POOLS[c]) expect(picks.filter((p) => p === id).length, `${start} ch${c} ${id}`).toBeGreaterThanOrEqual(2);
        for (let i = 1; i < 15; i++) expect(picks[i]).not.toBe(picks[i - 1]);
        picks.forEach((p) => expect(POOLS[c]).toContain(p));
      }
    }
  });

  it('different start dates give different orders', () => {
    const a = Array.from({ length: 15 }, (_, i) => regularForDay(i + 1, '2026-01-01')).join();
    const b = Array.from({ length: 15 }, (_, i) => regularForDay(i + 1, '2026-02-09')).join();
    expect(a).not.toBe(b);
  });

  it('special days always give their special; Just-ours days their leaf', () => {
    expect(SPECIALS.map((s) => s.day)).toEqual([1, 7, 15, 21, 30, 38, 50, 60, 66, 75]);
    for (const s of SPECIALS) expect(specimenForDay(s.day, START)).toBe(s.id);
    for (const j of OURS) expect(specimenForDay(j.day, START, OURS)).toBe(j.id);
    expect(specimenForDay(12, START)).toBe(regularForDay(12, START));
  });

  it('a moved Just-ours leaf (Sheet override) follows its new day', () => {
    const moved = [{ id: 'lily', day: 13 }, OURS[1]];
    expect(specimenForDay(12, START, moved)).toBe(regularForDay(12, START));
    expect(specimenForDay(13, START, moved)).toBe('lily');
    expect(slotForDay(13, moved)).toBe('lily');
  });

  it('ids are unique, rarity escalates', () => {
    expect(new Set(BUILTIN_IDS).size).toBe(BUILTIN_IDS.length);
    expect(BUILTIN_IDS.length).toBe(40);
    expect(rarityOf('bay')).toBe('common');
    expect(rarityOf('oak')).toBe('uncommon');
    expect(rarityOf('pansy')).toBe('rare');
    expect(rarityOf('sp-crown')).toBe('very-rare');
    expect(rarityOf('lily')).toBe('very-rare');
    expect(kindOf('lily')).toBe('ours');
    expect(chapterOf(46)).toBe(4);
  });
});

describe('collectSpecimens', () => {
  it('pressed days collect their own species; every special on a pressed special day', () => {
    const c = collectSpecimens(mk({}), START);
    expect(c.byDay.get(7)![0].id).toBe('sp-clover4');
    expect(c.byDay.get(7)!.map((x) => x.id)).toContain(regularForDay(7, START));
    expect(c.byDay.get(8)).toHaveLength(1);
    expect(c.waiting).toEqual([]);
  });

  it('worked example: day 21 missed, day 22 steady -> day 22 shows the day-21 special and still counts its own', () => {
    const c = collectSpecimens(mk({ 21: 'missed' }), START);
    expect(c.byDay.has(21)).toBe(false);
    const d22 = c.byDay.get(22)!;
    expect(d22).toHaveLength(2);
    expect(d22[0]).toMatchObject({ id: 'sp-moonflower', day: 22, fromDay: 21, waited: true, kind: 'special' });
    expect(d22[1]).toMatchObject({ id: regularForDay(22, START), waited: false });
    expect(c.found.has('sp-moonflower')).toBe(true);
    expect(c.found.has(regularForDay(22, START))).toBe(true);
  });

  it('a special keeps waiting through partial and missed days until one is pressed', () => {
    const states: Record<number, DayState> = { 21: 'partial', 22: 'missed', 23: 'partial' };
    expect(collectSpecimens(mk(states, 23), START).waiting).toEqual(['sp-moonflower']);
    const c = collectSpecimens(mk(states, 24), START);
    expect(c.byDay.get(24)![0].id).toBe('sp-moonflower');
    expect(c.waiting).toEqual([]);
  });

  it('two waiting specials arrive together', () => {
    const c = collectSpecimens(mk({ 12: 'missed', 13: 'missed', 14: 'missed', 15: 'missed', 16: 'steady' }, 16), START, OURS);
    expect(c.byDay.get(16)!.map((x) => x.id).slice(0, 2)).toEqual(['lily', 'sp-roots']);
  });

  it('grace-covered days collect the common species; the special waits', () => {
    const c = collectSpecimens(mk({ 21: 'missed' }, 21, [21]), START);
    expect(c.byDay.get(21)!.map((x) => x.id)).toEqual([regularForDay(21, START)]);
    expect(c.found.has('sp-moonflower')).toBe(false);
    expect(c.waiting).toEqual(['sp-moonflower']);
  });

  it('gentle counts as pressed; future and today do not', () => {
    const c = collectSpecimens(mk({ 7: 'gentle', 8: 'today', 9: 'future' }, 9), START);
    expect(c.byDay.get(7)![0].id).toBe('sp-clover4');
    expect(c.byDay.has(8)).toBe(false);
    expect(c.byDay.has(9)).toBe(false);
  });

  it('Just-ours override: a leaf moved to day 9 collects there', () => {
    const ours = [{ id: 'lily', day: 9 }];
    const c = collectSpecimens(mk({}), START, ours);
    expect(c.byDay.get(9)![0].id).toBe('lily');
    expect(c.byDay.get(12)!.some((x) => x.id === 'lily')).toBe(false);
  });
});

describe('buildCatalog', () => {
  it('bundled copy covers all 40 built-ins with text', () => {
    const cat = buildCatalog(bundled);
    expect(cat).toHaveLength(40);
    for (const c of cat) { expect(c.name.length).toBeGreaterThan(1); expect(c.latin).not.toBe(''); expect(c.description.length).toBeGreaterThan(20); }
    expect(cat.find((c) => c.id === 'sp-crown')).toMatchObject({ kind: 'special', rarity: 'very-rare', day: 75 });
    expect(cat.find((c) => c.id === 'oak')).toMatchObject({ kind: 'regular', rarity: 'uncommon', chapter: 3, day: null });
  });

  it('Sheet rows override text; blank cells keep the bundled text', () => {
    const cat = buildCatalog(bundled, [{ id: 'oak', name: 'Big oak', latin: '', description: 'Mine.' }]);
    const oak = cat.find((c) => c.id === 'oak')!;
    expect(oak).toMatchObject({ name: 'Big oak', description: 'Mine.' });
    expect(oak.latin).toBe(bundled.find((b) => b.id === 'oak')!.latin);
  });

  it('an unknown id becomes a Just-ours leaf on a free day; special days are refused', () => {
    const cat = buildCatalog(bundled, [
      { id: 'lily', day: '27', name: 'Lily', latin: 'Lilium nostrum', description: 'Ours.' },
      { id: 'clash', day: 21, name: 'Clash' },
      { id: 'nodate', name: 'No date' },
    ]);
    expect(cat).toHaveLength(41);
    expect(cat.find((c) => c.id === 'lily')).toMatchObject({ kind: 'ours', rarity: 'very-rare', day: 27 });
    expect(oursSlots(cat)).toEqual([{ id: 'lily', day: 27 }]);
    expect(specimenForDay(27, START, oursSlots(cat))).toBe('lily');
    expect(specimenForDay(21, START, oursSlots(cat))).toBe('sp-moonflower');
  });
});

describe('Just ours reference leaves', () => {
  const catalog = buildCatalog([...bundled, ...bundledOurs]);
  const slots = oursSlots(catalog);
  const IDS = ['lily', 'mallathon', 'spacers', 'middlesex', 'bmw', 'finsandfurs', 'mercedes', 'jewel', 'goldleaf'];

  it('nine very rare leaves, each on its own day, none on a special day', () => {
    expect(slots.map((s) => s.id)).toEqual(IDS);
    expect(slots.map((s) => s.day)).toEqual([18, 26, 34, 41, 48, 52, 57, 64, 72]);
    const days = [...slots.map((s) => s.day), ...SPECIALS.map((s) => s.day)];
    expect(new Set(days).size).toBe(days.length);
    for (const s of slots) {
      expect(kindOf(s.id)).toBe('ours');
      expect(rarityOf(s.id)).toBe('very-rare');
      expect(specimenForDay(s.day, START, slots)).toBe(s.id);
      expect(chapterOf(s.day)).toBeGreaterThanOrEqual(2);
    }
  });

  it('carry copy: name, Latin, a description, and no placeholder text', () => {
    for (const c of catalog.filter((x) => x.kind === 'ours')) {
      expect(c.name && c.latin && c.description.length > 40, c.id).toBeTruthy();
      expect(`${c.name} ${c.description}`).not.toMatch(/mystery|nirsh will tell/i);
    }
  });

  it('a reference day that was missed waits for the next pressed day', () => {
    const c = collectSpecimens(mk({ 26: 'missed' }, 30), START, slots);
    expect(c.byDay.get(26)?.some((x) => x.id === 'mallathon')).toBeFalsy();
    const next = c.byDay.get(27) ?? [];
    expect(next[0]).toMatchObject({ id: 'mallathon', fromDay: 26, waited: true });
    expect(c.found.has('mallathon')).toBe(true);
  });

  it('a Sheet row with a reference id overrides its text and keeps its day', () => {
    const cat = buildCatalog([...bundled, ...bundledOurs], [{ id: 'bmw', name: 'Roundel leaf' }]);
    const b = cat.find((x) => x.id === 'bmw')!;
    expect(b.name).toBe('Roundel leaf');
    expect(b.day).toBe(48);
    expect(b.description).toBe(bundledOurs.find((o) => o.id === 'bmw')!.description);
  });
});

describe('notes from Nirsh', () => {
  it('75 notes, short, none repeats within a chapter', () => {
    for (const c of [1, 2, 3, 4, 5] as const) {
      const notes = Array.from({ length: 15 }, (_, i) => loveNoteFor((c - 1) * 15 + i + 1, loveNotes));
      expect(new Set(notes).size).toBe(15);
      for (const n of notes) {
        expect(n.split(/\s+/).length, n).toBeLessThanOrEqual(18);
        expect(n).not.toMatch(/[!\u2014\u2019\u201C\u201D]/);
      }
    }
    expect(loveNoteFor(38, loveNotes)).toBe(loveNoteFor(38, loveNotes));
  });
});
