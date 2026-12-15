import { cloneHabits, DEFAULT_SETTINGS } from 'src/core/defaults';
import { addDays, diffDays, weekday } from 'src/core/dates';
import { planFor } from 'src/core/plan';
import type { BodyEntry, Day, Habit, HabitLog, ISODate, JournalEntry, Level, Note, Settings, Workout } from 'src/core/types';
import type { Tables } from './csv';

export interface DemoData extends Tables { settings: Settings; today: ISODate; startDate: ISODate }

/** Deterministic PRNG so the demo (and its tests) never flicker. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Day-number scripts for the first 37 days (everything after is generated).
const MISSED = new Set([9, 27]);
const PARTIAL = new Set([4, 20, 36]);
const GENTLE = new Map<number, Day['gentleReason']>([[12, 'period'], [13, 'period']]);
const PERFECT = new Set([28, 29, 30, 31, 32, 33, 34]);

const ANSWERS = [
  'I want to feel like my days belong to me again. Small things, done kindly.',
  'Slept badly but still drank the water and read. That counts.',
  'The walk after lunch changed my whole afternoon.',
  'I keep waiting to feel ready. Ready is not coming. Starting is.',
  'Noticed I am less hard on myself when I tick the small version.',
  'A slow morning, tea, five pages. I would not trade it.',
  'Energy dipped around four. I stretched instead of scrolling.',
  'Told a friend about the 75 days and she wants to join.',
  'Today was loud. The journal was the only quiet part.',
  'I am proud that I came back after the missed day without a speech.',
  'My skin feels calmer. Might be the gua sha, might be the water, might be me.',
  'Rest is part of the plan. I keep having to relearn that.',
];
const GRATITUDE = ['Morning light on the balcony', 'A long call with Mum', 'Warm socks', 'Good coffee', 'The gym being empty', 'My sister\'s voice note', 'Rain on the window', 'Finishing a chapter', 'Fresh sheets', 'A text from Nirsh', 'Mango season', 'Quiet trains', 'Stretching', 'Having a plan'];

export function demoStart(real: ISODate): ISODate { return addDays(real, -37); }

/** Day-38 profile by default; `day` (1..76) time-travels. `real` is the actual today (day 38 lands on it). */
export function buildDemo(real: ISODate, day = 38): DemoData {
  const N = Math.min(76, Math.max(1, Math.round(day)));
  const start = demoStart(real);
  const today = addDays(start, N - 1);
  const rand = rng(7501);
  const habits = cloneHabits();
  const logs: HabitLog[] = [];
  const days: Day[] = [];
  const workouts: Workout[] = [];
  const body: BodyEntry[] = [];
  const journal: JournalEntry[] = [];
  const stamp = (d: ISODate) => `${d}T19:30:00.000Z`;
  const by = Object.fromEntries(habits.map((h) => [h.id, h])) as Record<string, Habit>;

  const put = (date: ISODate, h: Habit, level: Level) => {
    if (level === 'none') return;
    let value = 1;
    if (h.kind !== 'check') {
      value = level === 'full'
        ? Math.round(h.fullTarget * (1 + rand() * 0.25))
        : Math.round(h.minTarget + rand() * (h.fullTarget - h.minTarget - 1));
      if (h.id === 'steps') value = Math.round(value / 50) * 50;
      if (h.id === 'water') value = Math.round(value / 50) * 50;
      if (h.id === 'read') value = level === 'full' ? 10 + Math.floor(rand() * 17) : 1 + Math.floor(rand() * 9);
      if (h.id === 'sleep') value = Math.round(value / 5) * 5;
      if (h.id === 'guasha') value = level === 'full' ? 5 : 1;
    }
    logs.push({ id: `${date}:${h.id}`, date, habitId: h.id, value, level, note: '', updated_at: stamp(date), deleted: false });
  };

  const last = Math.min(N, 75);
  for (let n = 1; n <= last; n++) {
    const date = addDays(start, n - 1);
    const isToday = n === N;
    if (MISSED.has(n) && !isToday) continue;
    const gentleReason = GENTLE.get(n);
    if (gentleReason) {
      days.push({ date, gentle: true, gentleReason, focusDone: false, mood: 2, energy: 2, updated_at: stamp(date), deleted: false });
      for (const id of ['sleep', 'water', 'read', 'journal']) put(date, by[id], id === 'water' ? 'min' : 'full');
      if (n === 12) put(date, by.move, 'full');
      continue;
    }
    if (isToday) { // an ordinary day mid-flow: morning habits in, the rest still ahead
      put(date, by.sleep, 'full'); put(date, by.water, 'min'); put(date, by.guasha, 'full');
      continue;
    }
    for (const h of habits) {
      let lv: Level;
      if (PERFECT.has(n)) lv = 'full';
      else if (PARTIAL.has(n)) lv = h.id === 'sleep' || h.id === 'read' ? 'full' : h.id === 'water' ? 'min' : 'none'; // 3 of 8 → under 60%
      else lv = rand() < 0.62 ? 'full' : rand() < 0.7 ? 'min' : 'none';
      if (!PARTIAL.has(n) && !PERFECT.has(n) && h.id === 'water' && lv === 'none') lv = 'min';
      put(date, h, lv);
    }
    if (rand() < 0.18) days.push({ date, gentle: false, gentleReason: '', focusDone: true, mood: null, energy: null, updated_at: stamp(date), deleted: false });
  }

  const trainingDays = DEFAULT_SETTINGS.trainingDays;
  const moved = new Set(logs.filter((l) => l.habitId === 'move' && l.level !== 'none').map((l) => l.date));
  for (const date of [...moved].sort()) {
    const plan = planFor({ date, trainingDays, workouts: [], gentle: days.some((d) => d.date === date && d.gentle) });
    const trained = trainingDays.includes(weekday(date));
    workouts.push({
      id: `w-${date}`, date, type: plan.type, routineId: null,
      minutes: trained ? 30 + Math.round(rand() * 6) * 5 : 10 + Math.round(rand() * 2) * 5,
      effort: trained ? ((2 + Math.floor(rand() * 4)) as 2 | 3 | 4 | 5) : 1,
      note: '', updated_at: stamp(date), deleted: false,
    });
  }

  const startW = 68.4, endW = 66.9;
  for (let n = 1; n <= Math.min(N, 75); n += 3) {
    const date = addDays(start, n - 1);
    const trend = startW + (endW - startW) * Math.min(1, (n - 1) / 37);
    const w = Math.round((trend + (rand() - 0.5) * 0.7) * 10) / 10;
    body.push({
      id: `b-${date}`, date, weightKg: w, waistCm: n % 9 === 1 ? Math.round((74 - n * 0.035 + (rand() - 0.5)) * 10) / 10 : null,
      hipsCm: null, chestCm: null, armCm: null, thighCm: null, note: '', updated_at: stamp(date), deleted: false,
    });
  }

  let g = 0;
  for (const l of logs.filter((x) => x.habitId === 'journal' && x.level !== 'none').sort((a, b) => a.date.localeCompare(b.date))) {
    const n = diffDays(start, l.date) + 1;
    journal.push({
      date: l.date, promptId: `p${String(Math.min(75, Math.max(1, n))).padStart(2, '0')}`,
      answer: ANSWERS[(n + g) % ANSWERS.length],
      gratitude: [GRATITUDE[(g * 3) % GRATITUDE.length], GRATITUDE[(g * 3 + 1) % GRATITUDE.length], GRATITUDE[(g * 3 + 2) % GRATITUDE.length]],
      updated_at: stamp(l.date), deleted: false,
    });
    g++;
  }

  const notes: Note[] = N >= 2 ? [{
    id: 'note-demo-1', text: 'Thirty-eight days in. I noticed you came back after the tough ones. Proud of you. Now put the phone down and come say hi.',
    from: 'Nirsh', created_at: stamp(addDays(today, -1)), dismissed: false, updated_at: stamp(addDays(today, -1)), deleted: false,
  }] : [];

  const settings: Settings = {
    ...DEFAULT_SETTINGS, name: 'Shady', startDate: start, why: 'To feel strong and calm in my own body, and to keep promises to myself.',
    onboarded: true, remindersOn: false,
  };
  return { habits, logs, days, workouts, body, journal, notes, settings, today, startDate: start };
}
