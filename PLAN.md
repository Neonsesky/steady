# 75 Steady: build plan

> For Fatima (Shady). From Nirsh. Opus planned it and only reviews. Sonnet workers build it and Haiku checkers verify it.
> Repo `~/Documents/GitHub/steady` → `github.com/Neonsesky/steady` → `neonsesky.github.io/steady/`
> Binding build contract: `SPEC.md`. Visual direction and tokens: `DESIGN-BRIEF.md`. Habit science: `research/gamification-notes.md`.

The goal isn't to be perfect for 75 days. It's to become someone who keeps showing up. Every product decision below comes back to that line.

---

## 0. What changes from her brief

Her brief is a feature list. These are the improvements, each one tied to a reason:

| Her brief | What we build | Why |
|---|---|---|
| Habit checklist | Every habit has a **full** and a **minimum** version. Example: Workout is "45 min session" in full, or "10-min walk" as the minimum | Tiny-habit research (Fogg). On a bad day the minimum still counts as showing up, so the streak survives and the identity holds |
| "Missing doesn't restart" | **Steady streak with grace leaves.** Each 7 steady days earn 1 grace leaf (bank holds 3). A missed day spends one automatically. The streak breaks only on a second miss in a row with no grace left (never miss twice) | Her stated philosophy, made into a mechanic she can see |
| Streak/XP/levels/badges | A **herbarium** system: each day presses a leaf into her 75-leaf book. Levels are growth stages. Badges are gold-foil **seals**. The 75 days run as 5 **chapters** of 15 | Gamified but premium. The rewards are objects with a story, not confetti and coins |
| Motivational quotes | **Letters from Nirsh** unlock on days 1, 15, 30, 38 (halfway), 45, 60 and 75, plus a **comeback letter** the first time she returns after a miss. **Notes**: he can drop a short message in the Sheet and it appears on Today | Relatedness is the strongest retention driver for a personal app. Generic quotes are slop |
| Daily dashboard | **Today** shows one ring, one primary action and her quick-log chips. One-tap logging for every habit | Fewer taps means it gets used every day |
| Recovery days | **Gentle day** toggle (period, sick, travel, low energy). It swaps the plan to the recovery set and the day still counts | Cycle-aware without being a period app (she has Ketchup) |
| Body progress | Weight plotted as a **7-day trend line** (daily dots faded). Measurements every 7 days. **Progress photos stay on the phone only**, with a side-by-side compare of day 1 vs now | Daily weight noise demotivates. Photos are private health data |
| Analytics | **Week review** ritual every 7th day: three numbers, the best habit, the one to nudge, and picking next week's **focus** from 3 options | Reflection plus autonomy (self-determination theory) |
| Reminders | Google Calendar events from Apps Script: a morning intention and an evening check-in, with times set in Settings | Proven in Ketchup. Free and reliable on iOS, no push server needed |
| — | **Why statement** set in onboarding, shown on gentle or missed days | Implementation intentions and identity framing |
| — | **Gua Sha guided timer** (zones and seconds), **workout routine player** (step list with interval timer) | Turns logging into doing |

Out of scope for v1: Samsung Health, accounts and cloud auth. The Sheet already is the cloud. Web Push and sound are out too (haptics only).

## 1. Backend: Sheets + Apps Script (settled stack)

This is a reuse of Ketchup's backend shape (`~/Documents/GitHub/ketchup/apps-script/`):
- Passphrase `APP_KEY`.
- POSTs are `text/plain`.
- Every response is a `{ok,data}` envelope.
- Columns are found by header name.
- The server writes `server_updated_at`.
- Upserts are last-write-wins by `updated_at`, deletes are soft, and the app pulls with `changes&since`.
- `setup()`, `selfTest()` and a `Log` tab.

**Tabs:**
- `Settings` (key, value)
- `Habits` (habit definitions)
- `Days` (one row per date: `gentle`, `focus`, `notes`)
- `Logs` (one row per date+habit: `value`, `level` full|min|none)
- `Workouts`
- `Body`
- `Journal`
- `Letters` (written by Nirsh in the Sheet or seeded; `unlock_day`, `kind` milestone|comeback)
- `Notes` (Nirsh → her, shown on Today until dismissed)
- `Log`

Progress photos never sync. They live in IndexedDB only.

Gamification state (XP, level, streak, grace, seals) is **never stored**. It is derived by pure functions from Logs + Days, so every device agrees and nothing can drift.

Reminders: a daily trigger keeps a "75 Steady" calendar with the morning and evening events for the next 7 days, and removes them after day 75.

## 2. Product

### Tabs
Bottom bar on phone, side rail on desktop.

| Tab | Content |
|---|---|
| **Today** | Day N of 75 and the chapter name. **The sprig ring**: a sage sprig curving into a ring, one leaf per habit, filling as she logs. One line: XP today, then streak, then grace leaves. Habit list as rows. Tap = full. Long-press or chevron opens a sheet: full / minimum / not today, plus value chips (water 250 ml steps, steps quick chips, sleep hour chips). The Gentle day toggle. Today's journal prompt card. A Nirsh note or unlocked letter card when there is one |
| **Journey** | **The Herbarium**: 75 leaf cells in 5 chapter rows of 15. A full leaf is pressed sage, a partial leaf is an outline with a fill level, a gentle day is a soft leaf, a missed day is a faint outline (never red), and the future is dotted. Tap a day to edit it retroactively (up to 3 days back counts fully, older edits are allowed but marked). Level card. The seals cabinet (earned in gold, locked in debossed blind emboss with their hint). Letters archive |
| **Move** | Today's plan: training or recovery, following the alternation rule and her schedule. The routine library is seeded with about 12 routines (strength, pilates, walk, yoga flow, mobility, stretch), each with steps. The routine player has an interval timer and a wake lock. Workout log: type, minutes, effort as 1–5 chips, note. The Gua Sha guided timer lives here too |
| **Progress** | Week/month/all switch. Completion % with a comparison ("vs last week"). One main chart: daily completion line or bars. Per-habit consistency as a ranked list with thin bars. Body: weight trend chart, measurements table, the photos compare slider. Week review entry |
| **Journal** | Today's guided prompt (75 written prompts, one per day, matched to the chapter theme), 3 gratitude lines, mood and energy chips. Archive with search and a filter by chapter |

Settings is a sheet from the Today header avatar. It covers:
- name, start date, habits (add, edit, archive, reorder; targets; full/min text; training schedule)
- reminder times
- theme (light/dark/auto)
- Sheet connection
- export/import CSV
- install guide
- about

### Default habits (editable in onboarding)

| Habit | Full | Minimum |
|---|---|---|
| Sleep | 7–8 h | 6 h or in bed by 23:00 |
| Water | 2.5 L | 1.5 L |
| Steps | 10,000 | 5,000 |
| Move | Planned workout | 10-min walk/stretch |
| Nourish | Nutrition goal met | One good meal |
| Gua Sha | 5 min routine | 1 min |
| Read | 10 pages | 1 page |
| Journal | Prompt + gratitude | One line |

### Onboarding
5 steps, skippable after step 2:
1. Her name and start date (today / pick).
2. Choose habits and targets (chips).
3. Training days (weekday chips, the rest become recovery).
4. Her why ("I'm doing this because…").
5. Connect the Sheet, or "Keep it on this phone for now".

The first letter unlocks at the end of onboarding.

## 3. Gamification spec (core rules)

Worked examples are binding, so encode them in tests.

- **XP:** each habit gives full = 10 and minimum = 5.
  - A **steady day** is ≥ 60% of the active habits done at least at minimum level, or any gentle day with ≥ 2 habits logged. It adds +20.
  - A perfect day (all habits full) adds +15 more.
  - A comeback day (a steady day right after a missed day) adds +25.
  - Example: 8 habits, 5 full + 2 minimum + 1 none = 50+10 = 60. 7/8 = 87.5% ≥ 60%, so steady +20. Total 80 XP.
- **Day state:**
  - `full`: every habit at full level.
  - `steady`: meets the steady rule.
  - `gentle`: the gentle toggle is on and ≥ 2 habits are logged.
  - `partial`: some habits logged, but below the steady rule.
  - `missed`: nothing logged, or the day is past and partial.
  - `future`.
  - Partial counts for XP but not for the streak.
- **Streak and grace:**
  - The streak counts consecutive steady|full|gentle days.
  - Every 7th consecutive streak day earns 1 grace leaf, banked up to 3.
  - A missed or partial day auto-spends 1 grace leaf if she has one. The streak continues and the day shows a grace mark.
  - With no grace left, the streak resets to 0, but the challenge day count never resets.
  - Example: days 1–7 steady → grace 1. Day 8 missed → grace 0, streak 7 continues. Days 9–10 steady → streak 9. Day 11 missed with grace 0 → streak 0.
  - Today counts as missed only after the day ends.
- **Levels (10):** Seed 0, Root 150, Sprout 400, Leaf 800, Stem 1300, Bud 1900, Bloom 2600, Grove 3400, Evergreen 4300, Steady 5300 XP.
  - Calibrated so ~70 XP/day on average reaches Steady around day 75.
  - The level-up moment is a sheet with the new stage's pressed-plant illustration.
- **Chapters:** 1 Roots (days 1–15), 2 Rhythm (16–30), 3 Strength (31–45), 4 Bloom (46–60), 5 Steady (61–75).
  - Finishing a chapter opens a short chapter review and the next chapter's letter.
- **Seals:** 24 seals. Each has a criterion as a pure predicate, a name, a one-line story and a locked hint. Some examples:
  - First steady day
  - Seven in a row
  - Fortnight (14)
  - Thirty-strong
  - Hydrated week (water full ×7)
  - 100k steps (cumulative)
  - Half a million steps
  - Early riser (sleep full ×7)
  - First gentle day honoured
  - Comeback
  - Second wind (3 comebacks)
  - Bookworm (cumulative pages ≥ 300)
  - Glow ritual (gua sha ×20)
  - Ten pages of you (10 journal entries)
  - Thirty reflections
  - Perfect day
  - Perfect week
  - Each of the 5 chapters complete
  - Halfway
  - Day 75
  - Steady level
- **Weekly focus:** on days 7/14/21/… the week review offers 3 focuses (e.g. "Water before coffee", "In bed by 23:00", "One extra walk"). The chosen focus appears on Today with its own small bonus of +10 per day she does it.
- **Celebration grammar:** small things get small motion. A habit tick gives a leaf fill and a haptic. A steady day gives the leaf being "pressed" into the herbarium (a 600 ms ink-press). A seal gives a gold foil seal stamping in with a sheen once. A level up gets the full sheet. There is no confetti, no coins and no sound.

## 4. Stack and budget

Same as Ketchup:
- Vite + Preact + `@preact/signals` + `idb-keyval` + `vite-plugin-pwa` (prompt to refresh), strict TS.
- Vitest (core rules, sync) and Playwright headless (e2e, a11y with axe).
- Hand-rolled SVG charts with no chart library.

Budget: Lighthouse mobile ≥ 95 on every category, initial JS < 120 KB gz, fonts self-hosted woff2 (2 families, subset).

Offline-first: IndexedDB is the truth and an outbox syncs. `?demo=1` loads a seeded day-38 profile with realistic mixed history for QA.

## 5. Team and waves

| Wave | Workers (Sonnet unless noted) | Output |
|---|---|---|
| **W1** (parallel) | **1a Brand**: tokens, fonts, icon set, leaf/sprig/seal art, app icons. **1b Backend**: Code.gs, PROTOCOL, mock server, tests. **1c Core**: types, dates, scoring/streak/levels/seals/analytics (pure, tested), data layer (idb, outbox, sync, demo seed). **1d Words**: 75 prompts, letters (drafts in Nirsh's voice), seal stories, level and chapter copy, routines, gua sha script, microcopy (humanizer + unslop copy rules) | Foundations that meet only at SPEC.md, `src/core/types.ts`, `tokens.css` |
| **Council 1** (Haiku ×3 parallel) | Brand critic (unslop signs + taste), behaviour critic (gamification-notes vs core rules), copy critic (humanizer) | Findings into STATUS.md Requests |
| **W2** (parallel worktrees) | **2a** Shell, router, tab bar/rail, sheets, toasts, onboarding, Today. **2b** Journey (herbarium, seals cabinet, letters, level) + Progress (charts, body, photos, week review). **2c** Move (plan, library, player, gua sha) + Journal + Settings/sync/connection | All screens on demo data |
| **W3** | Integration and motion: merge, celebration grammar, transitions, haptics, empty states, offline/sync states, PWA install flow | One coherent app |
| **QA council** (Haiku ×5 parallel) | Visual QA (320/390/1280 light+dark vision review), break-ui worst cases, a11y + Lighthouse + bundle size, e2e smoke + persona run ("Fatima, days 1–75" simulated with a time-travel query param, reporting friction), sloplint/unslop audit | Scored report in STATUS.md |
| **W4** | Fix wave from QA findings, then the gate re-run | Green gate |
| **Ship** | Parent: create GitHub repo, Pages deploy, verify live, SETUP.md for the Sheet. Nirsh: paste Code.gs, run setup(), deploy web app (needs his Google login) | Live app |
