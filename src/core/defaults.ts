import type { Habit, Settings } from './types';

const T = '1970-01-01T00:00:00.000Z';
const base = { archived: false, updated_at: T, deleted: false } as const;

/** The 8 habits of PLAN §2. Water is ml, sleep is minutes, steps and pages are counts. */
export const DEFAULT_HABITS: Habit[] = [
  { ...base, id: 'sleep', name: 'Sleep', icon: 'moon', kind: 'duration', unit: 'min', fullTarget: 420, minTarget: 360,
    fullLabel: '7 to 8 hours', minLabel: '6 hours, or in bed by 23:00', order: 0, gentleKeep: true },
  { ...base, id: 'water', name: 'Water', icon: 'glass', kind: 'volume', unit: 'ml', fullTarget: 2500, minTarget: 1500,
    fullLabel: '2.5 L', minLabel: '1.5 L', order: 1, gentleKeep: true },
  { ...base, id: 'steps', name: 'Steps', icon: 'footprints', kind: 'count', unit: 'steps', fullTarget: 10000, minTarget: 5000,
    fullLabel: '10,000 steps', minLabel: '5,000 steps', order: 2, gentleKeep: false },
  { ...base, id: 'move', name: 'Move', icon: 'dumbbell', kind: 'check', unit: '', fullTarget: 1, minTarget: 1,
    fullLabel: 'The planned workout', minLabel: 'A 10-minute walk or stretch', order: 3, gentleKeep: false },
  { ...base, id: 'nourish', name: 'Nourish', icon: 'bowl', kind: 'check', unit: '', fullTarget: 1, minTarget: 1,
    fullLabel: 'Nutrition goal met', minLabel: 'One good meal', order: 4, gentleKeep: false },
  { ...base, id: 'guasha', name: 'Gua Sha', icon: 'guasha', kind: 'duration', unit: 'min', fullTarget: 5, minTarget: 1,
    fullLabel: 'The 5-minute routine', minLabel: 'One minute', order: 5, gentleKeep: false },
  { ...base, id: 'read', name: 'Read', icon: 'book', kind: 'count', unit: 'pages', fullTarget: 10, minTarget: 1,
    fullLabel: '10 pages', minLabel: 'One page', order: 6, gentleKeep: true },
  { ...base, id: 'journal', name: 'Journal', icon: 'pen', kind: 'check', unit: '', fullTarget: 1, minTarget: 1,
    fullLabel: 'The prompt and three gratitudes', minLabel: 'One line', order: 7, gentleKeep: true },
];

export const DEFAULT_SETTINGS: Settings = {
  name: '', startDate: null, why: '', trainingDays: [1, 3, 5], theme: 'auto', weekStartsOn: 1, units: 'metric',
  reminderMorning: '08:00', reminderEvening: '21:00', remindersOn: false, weeklyFocus: {},
  onboarded: false, syncUrl: '', syncKey: '', lastSyncAt: null,
};

/** Settings that travel to the Sheet. The connection itself (url, key, lastSyncAt) never does. */
export const SYNCED_SETTINGS = [
  'name', 'startDate', 'why', 'trainingDays', 'theme', 'weekStartsOn', 'units',
  'reminderMorning', 'reminderEvening', 'remindersOn', 'weeklyFocus', 'onboarded',
] as const satisfies readonly (keyof Settings)[];
export type SyncedSettingKey = (typeof SYNCED_SETTINGS)[number];

export const cloneHabits = (): Habit[] => DEFAULT_HABITS.map((h) => ({ ...h }));
