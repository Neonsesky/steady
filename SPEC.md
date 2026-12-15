# 75 Steady: build contract (binding for every worker)

App: **75 Steady**, a gentle 75-day habit journey for Fatima (nickname "Shady"), built by Nirsh.
All brand strings live in `src/brand.ts`. Product background is in `PLAN.md`, visual rules in `DESIGN-BRIEF.md`, and habit science in `research/gamification-notes.md`.
Precedence: where they disagree, SPEC > DESIGN-BRIEF > PLAN.

## 0. House rules (non-negotiable)
- **Headless only.** Never open a visible window: no `open`, no headed browsers, no `vite --open`, no osascript.
  - Playwright runs `headless:true` and Chrome runs `--headless=new`.
  - Dev servers bind to 127.0.0.1 on your assigned port only. Start them in the background and kill them when you finish (record the PID).
- Stay inside the repo (or your assigned worktree).
  - Touch only the files your brief says you own.
  - If you need a change elsewhere, add `- [wX → owner] request` under `## Requests` in `STATUS.md`.
  - Read STATUS.md (all sections, including Requests) FIRST.
- Commit your own files on your branch: `git add <paths>`, never `git add -A`, never force-push, never push.
- Finish by appending a ≤20-line section to `STATUS.md` (built / real test output / gaps). Never claim a test passed unless you ran it.
- No runtime third-party requests: no CDNs, no Google Fonts, no analytics. Fonts are self-hosted with their licences included.
- Load the skills your brief names with `skill_view` before you design or code, and follow them.

## 1. Stack
- Vite 6, Preact 10, `@preact/signals`, strict TypeScript, `idb-keyval` and `vite-plugin-pwa` (`registerType:'prompt'`).
- No UI kit, no Tailwind, no chart library. Plain CSS files per component, using `src/styles/tokens.css`.
- Tests: Vitest + `fake-indexeddb` for units; Playwright (chromium, headless) + `@axe-core/playwright` for e2e.
- Base path is `/steady/` (Pages URL `https://neonsesky.github.io/steady/`).
- Budget: initial JS ≤ 120 KB gz. Lighthouse mobile ≥ 95 in all four categories.
- Hash router: `#/today`, `#/journey`, `#/move`, `#/progress`, `#/journal`, `#/settings`, `#/onboarding`.

## 2. Ownership
| Path | Owner |
|---|---|
| `brand/**`, `public/icons/**`, `public/fonts/**`, `src/styles/tokens.css`, `src/styles/base.css`, `src/ui/icons.tsx`, `src/ui/art/**` (leaf, sprig, level plants, seal) | W1a Brand |
| `apps-script/**`, `SETUP.md` | W1b Backend |
| scaffold (`package.json`, `vite.config.ts`, `tsconfig*`, `index.html`, `src/main.tsx`, `playwright.config.ts`), `src/core/**`, `src/data/**`, `src/brand.ts`, `tests/unit/**` | W1c Core |
| `src/content/**` (prompts, letters, seals copy, levels, chapters, routines, guasha, focuses, microcopy) | W1d Words |
| `src/app/**`, `src/ui/*.tsx` other than icons (Sheet, Toast, Chip, Button, Ring, Stepper), `src/screens/Today/**`, `src/screens/Onboarding/**` | W2a |
| `src/screens/Journey/**`, `src/screens/Progress/**`, `src/ui/charts/**` | W2b |
| `src/screens/Move/**`, `src/screens/Journal/**`, `src/screens/Settings/**` | W2c |

## 3. Domain types (`src/core/types.ts`, from W1c; everyone imports these)
```ts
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
  levelName: string; xpIntoLevel: number; xpForNext: number | null; streak: number; pressed: number; bestStreak: number;
  grace: number; seals: SealState[]; finished: boolean; }
export interface SealState { id: string; earned: boolean; earnedOn: ISODate | null; progress: number /* 0..1 */; }
```
Timestamps are ISO UTC. IDs use `crypto.randomUUID()`, except HabitLog, whose id is `${date}:${habitId}`.

## 4. Core rules (`src/core/score.ts`, pure and fully unit-tested; the worked examples ARE tests)
- **Level per habit.**
  - `check`: logged = full. `min` only when explicitly picked.
  - Others: value ≥ fullTarget → full; value ≥ minTarget → min; else none. An explicit level override wins.
- **Active habits** for a date: not archived and not deleted. On gentle days, only those with `gentleKeep`.
  - Defaults with `gentleKeep`: sleep, water, journal, read.
  - On gentle days, Move counts as recovery: any workout of type mobility/stretch/walk/yoga = full.
- **XP.**
  - Per habit: full 10, min 5.
  - steady/full/gentle day +20. Full day +15 more. Comeback +15 (below a steady day). Weekly focus done +10.
  - Example A: 8 habits, 5 full + 2 min + 1 none → 50+10=60, 7/8 = 87.5% ≥ 60% → steady +20 → **80**.
  - Example B: all 8 full → 80+20+15 = **115**.
  - Example C: gentle, 4 gentleKeep habits, 2 full → 20+20 = **40**, state gentle.
- **State.**
  - `future` if date > today. `today` while it's today and not yet steady.
  - `full` if all active habits are full. `steady` if pct (min counts) ≥ 0.6. `gentle` if gentle and ≥ 2 logged.
  - `missed` only if a past day is not gentle and has 0 logged. Every other past non-qualifying day is `partial` (≥ 1 logged, < 60%, or a gentle day with 0–1 logged) and is **neutral**.
  - Today becomes full/steady/gentle as soon as it qualifies.
- **Rhythm, grace, days pressed** ("reward showing up, never punish"; iterate days 1..today; today only counts if it already qualifies and never changes anything while open).
  - **Days pressed** = count of full/steady/gentle days. It only goes up. This is the headline number in the UI; the run is secondary and labelled "rhythm" (`Progress.streak`).
  - Qualifying day: run++. At every 7th run value (run % 7 == 0), grace = min(3, grace+1).
  - Neutral day (partial, or gentle with 0–1 logged): nothing changes. The run holds, no grace is spent.
  - Miss: if grace > 0, then grace--, graceUsed = true, the run holds. Else the run **halves** (floor) and never zeroes unless it was already 0 or 1. Two uncovered misses in a row: 8 → 4 → 2.
  - **Worked example (test it exactly):** days 1–7 steady → run 7, grace 1. Day 8: 0 logged → grace 0, run 7, graceUsed. Days 9–10 steady → run 9. Day 11: 2 of 8 logged (partial) → run 9, grace 0, no change. Day 12: 0 logged → run 4 (halved). Day 13 steady → run 5, comeback +15. Day 14 gentle with 1 logged → run 5. Day 14 is not a comeback.
- **Comeback:** the first full/steady/gentle day after an uncovered miss (grace 0 at the time). Not after a graced miss, not after a partial day. Neutral days in between do not cancel it.
- **Levels:** thresholds `[0,150,400,800,1300,1900,2600,3400,4300,5300]`. Names from `src/content/levels.ts`: Seed, Root, Sprout, Leaf, Stem, Bud, Bloom, Grove, Evergreen, Steady.
- **dayIndex** = diffDays(startDate, date)+1, clamped 1..75. Days after 75: the challenge is finished, the app shows "Finished" plus a "Begin another 75" flow that keeps the archive.
- **Chapters:** 1–15, 16–30, 31–45, 46–60, 61–75.
- **Seals:** 24 seals, each a predicate in `src/core/seals.ts` that returns `{earned, earnedOn, progress}`. Copy comes from `src/content/seals.ts` (ids must match, hints must describe the predicate exactly).
  - first-steady: first steady or full day. seven-row / fortnight / thirty-strong read the rhythm (`streakAt`).
  - hydrated-week / early-riser / perfect-week: 7 of any 10 consecutive calendar days (rolling window) with full water / full sleep / a full day.
  - chapter-N: 9 of the 15 days in the chapter are full/steady/gentle.
- **Analytics** (`src/core/analytics.ts`):
  - weekly/monthly completion %, with a delta vs the previous period
  - per-habit consistency (% of days ≥ min)
  - best habit, weakest habit
  - totals: steps, litres, pages, workout minutes, gua sha sessions, journal entries
  - weight 7-day moving average
- **Plan** (`src/core/plan.ts`): training vs recovery for a date, from `trainingDays`. Two training days in a row are allowed only if the user's schedule has them. A recovery suggestion is offered if the effort average of the last 2 workouts ≥ 4.

## 5. Data and sync (W1c client, W1b server)
- Store (`src/data/store.ts`): signals `habits, logs, days, workouts, body, journal, notes, letters, settings, progress (computed), syncState`.
  - Actions write IndexedDB immediately, enqueue an outbox op, and debounce sync by 1.5 s.
  - `logHabit(date, habitId, value, level?)`, `setGentle`, `saveWorkout`, `saveBody`, `saveJournal`, `dismissNote`, `updateSettings`, `undo()`, `exportCSV()`, `importCSV()`, `syncNow()`.
- `?demo=1` seeds a realistic **day-38** profile in memory and never syncs it:
  - mixed history (mostly steady, 3 partial, 2 missed with 1 graced, 2 gentle, 1 perfect week)
  - workouts, a weight trend 68.4 → 66.9 kg with noise, journal entries, 1 unread note
  - `?demo=1&day=N` time-travels to day N (1..76) for QA.
- **Wire protocol**: Ketchup's (`~/Documents/GitHub/ketchup/apps-script/PROTOCOL.md`) extended.
  - Requests: POST `text/plain;charset=utf-8`, body `{key, action, ...}`.
  - Responses: `{ok:true,...}` or `{ok:false,error,message}`.
  - `ping` → `{ok, server_time, version}`.
  - `pull {since}` → `{ok, server_time, habits, logs, days, workouts, body, journal, notes, letters, settings}`.
  - `push {ops}`. Each op is `{kind:'habit'|'log'|'day'|'workout'|'body'|'journal'|'note', row}` or `{kind:'setting', key, value}`.
    - Rows are last-write-wins by `updated_at`; equal → incoming wins.
    - The server stamps `server_updated_at`.
    - The response is `{ok, server_time, applied, rejected}`.
  - `calendar.sync {startDate, reminderMorning, reminderEvening, remindersOn}` → `{ok, created, removed}`.
- Sheet tabs: `Habits, Logs, Days, Workouts, Body, Journal, Notes, Letters, Settings, Log`.
  - Columns are found by header name. Date cells are plain text. Arrays and objects are stored as JSON strings.
  - **Letters** are author-only rows (id, unlock_day, kind, title, body), seeded by `setup()` from `apps-script/letters.seed.json`. The app falls back to the bundled `src/content/letters.ts` when the Sheet has none.
- Sync cycle: push the outbox (batches of 100) → pull since `lastSyncAt` → merge by `updated_at`.
  - When offline: state is `offline`, with a retry on `online` and every 60 s while visible.

## 6. UX contract
- **Widths:** must look right at **320, 375, 390, 430** and 1280.
  - Phone: bottom tab bar with 5 tabs that respects safe areas.
  - ≥ 900 px: a 240 px side rail.
- **Touch and input:** targets ≥ 44 px, inputs ≥ 16 px font, `100dvh`, no tap highlight, `touch-action: manipulation`.
- **Logging:** a habit is ≤ 1 tap to log full and ≤ 2 taps for min / a value. Every write shows an Undo toast (6 s).
- **Sheets:** drag-down closes, Esc closes, focus is trapped, and focus returns to the trigger.
- **Motion and theme:**
  - Follow `prefers-reduced-motion`.
  - Theme setting: auto/light/dark.
  - Haptics: `navigator.vibrate?.(10)` on tick, `[12,40,12]` on a steady day.
- **Copy:** follow DESIGN-BRIEF. Missed days are never red or shaming; use rose only for destructive actions.
- **Accessibility:**
  - Everything has an accessible name. Herbarium cells get labels like `aria-label="Day 12, Tue 9 Dec, steady, 7 of 8 habits"`.
  - The ring has `role="img"` plus a text equivalent. Charts include a visually hidden data table.
- Anti-AI look: must pass `node ~/.hermes/shared-skills/hallmark/scripts/sloplint.mjs <file> --scope app` and the greps in DESIGN-BRIEF.

## Specimens (W5)

Every pressed day collects a leaf species for the Herbarium. Core: `src/core/specimens.ts` (pure), copy: `src/content/specimens.ts`, art: `src/ui/art/species/` (lazy chunk).

- 40 built-in species: 5 chapter pools of 6 (common, uncommon, uncommon+, rare flowers, rare with foil edge) and 10 very rare specials on days 1, 7, 15, 21, 30, 38, 50, 60, 66, 75. The Field guide counts these (and any Just-ours leaves).
- `specimenForDay(day, startDate, ours?)`: a special or Just-ours day always gives that leaf; otherwise `regularForDay` draws from the chapter pool, seeded by the start date, no neighbour repeats, each species at least twice per chapter.
- `collectSpecimens(days, startDate, ours?)`: pressed (full, steady, gentle) collects the day's leaf. A grace-covered day collects its common leaf. A special on an unpressed day waits and arrives on the next pressed day (`waited: true`, "It waited for you"), alongside that day's own leaf. The herbarium cell shows the first of them.
- Just ours tier (`kind: 'ours'`, very rare, foil): nine reference leaves bundled in `src/content/specimens.ts` (`ours`, `draft: true`): lily 18, mallathon 26, spacers 34, middlesex 41, bmw 48, finsandfurs 52, mercedes 57, jewel 64, goldleaf 72, all on non-special days, same waiting rule as specials. Art in `species/refs.ts`: botanical leaves that carry the reference in vein pattern, colour and shape, no logo artwork. The Sheet's Specimens tab overrides text by id (and day); a new id adds another Just-ours leaf; unknown ids fall back to a foil shape by hash.
- Sheet: tab `Specimens` (id, day, name, latin, description), seeded once from the bundled copy by `setup()`; `pull` returns `specimens` (day numeric). Regenerate the seed with `node apps-script/inline-specimens.mjs` (`--check` in tests).
- UI: future cells never show art (special days get a 4px gold dot beside the numeral); pressed cell opens the specimen sheet (plate, rarity, name, Latin in italic, description, pressed date, "Day details" button); Journey has a Field guide with chapter filters, found plates and debossed ghosts; Today's strip shows the real leaf pressing, with a pressed card under it (leaf, "A rare one" for very rare, and that day's note from Nirsh, signed). Notes: `src/content/loveNotes.ts`, 15 per chapter picked by day (`loveNoteFor`), also shown as "From Nirsh" on the specimen sheet. Field guide filters: chapters, Very rare (specials), Just ours; footer line from Nirsh.
- First open of a very rare leaf plays the foil sheen once (localStorage `steady.specimens.seen`). Motion respects reduced-motion.
