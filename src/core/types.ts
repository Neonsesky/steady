// Domain types: SPEC §3 verbatim. Everyone imports from here.
export type ISODate = string;              // 'YYYY-MM-DD' local date
export type Level = 'full' | 'min' | 'none';
export type HabitKind = 'check' | 'count' | 'duration' | 'volume'; // volume = ml, duration = minutes, count = steps/pages
export interface Habit { id: string; name: string; icon: string; kind: HabitKind; unit: string;
  fullTarget: number; minTarget: number; fullLabel: string; minLabel: string;
  order: number; archived: boolean; gentleKeep: boolean; // still expected on gentle days
  updated_at: string; deleted: boolean; }
export interface HabitLog { id: string /* `${date}:${habitId}` */; date: ISODate; habitId: string;
  value: number; level: Level; note: string; updated_at: string; deleted: boolean; }
export interface Day { date: ISODate; gentle: boolean; gentleReason: '' | 'period' | 'sick' | 'travel' | 'low' | 'rest';
  focusDone: boolean; mood: 1|2|3|4|5|null; energy: 1|2|3|4|5|null; updated_at: string; deleted: boolean; }
export interface Workout { id: string; date: ISODate; type: 'strength'|'pilates'|'yoga'|'walk'|'run'|'mobility'|'stretch'|'other';
  routineId: string | null; minutes: number; effort: 1|2|3|4|5|null; note: string; updated_at: string; deleted: boolean; }
export interface BodyEntry { id: string; date: ISODate; weightKg: number | null; waistCm: number | null; hipsCm: number | null;
  chestCm: number | null; armCm: number | null; thighCm: number | null; note: string; updated_at: string; deleted: boolean; }
export interface JournalEntry { date: ISODate /* one per day */; promptId: string; answer: string;
  gratitude: [string, string, string]; updated_at: string; deleted: boolean; }
export interface Note { id: string; text: string; from: string; created_at: string; dismissed: boolean; updated_at: string; deleted: boolean; }
export interface Photo { id: string; date: ISODate; pose: 'front'|'side'|'back'; blob: Blob; } // LOCAL ONLY, never synced
export interface Settings { name: string; startDate: ISODate | null; why: string; trainingDays: number[] /* 0=Sun */;
  theme: 'auto'|'light'|'dark'; weekStartsOn: 0|1; units: 'metric'|'imperial';
  reminderMorning: string /* 'HH:mm' or '' */; reminderEvening: string; remindersOn: boolean;
  weeklyFocus: Record<number /* week index 1..11 */, string /* focusId */>;
  onboarded: boolean; syncUrl: string; syncKey: string; lastSyncAt: string | null; }
export type DayState = 'full' | 'steady' | 'gentle' | 'partial' | 'missed' | 'future' | 'today';
export interface DayScore { date: ISODate; dayIndex: number /* 1..75 */; state: DayState; xp: number;
  done: number; min: number; total: number; pct: number; graceUsed: boolean; comeback: boolean; }
export interface Progress { dayIndex: number; chapter: 1|2|3|4|5; days: DayScore[]; xp: number; level: number /* 0..9 */;
  levelName: string; xpIntoLevel: number; xpForNext: number | null; streak: number /* the rhythm */; pressed: number /* days full/steady/gentle */; bestStreak: number;
  grace: number; seals: SealState[]; finished: boolean; }
export interface SealState { id: string; earned: boolean; earnedOn: ISODate | null; progress: number /* 0..1 */; }

/** Author-only letter row (SPEC §5): synced down from the Letters tab, or bundled in src/content/letters.ts. */
export interface Letter { id: string; unlock_day: number; kind: 'milestone' | 'comeback' | 'finished'; comebackNumber?: 1 | 2 | 3 | null; title: string; body: string; draft?: boolean; }
