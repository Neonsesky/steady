# 75 Steady — status

## Requests


## W1d Words (done)
Built: `src/content/` prompts (75, p01..p75), letters (7 milestone + 3 comeback + 1 finished, all `draft: true`, 65–88 words), seals (24, ids match SPEC), levels (10 + level-up sheet copy), chapters (5), routines (12, `minutes` = rounded sum of step seconds), guasha (full 300 s / min 60 s, 3 safety notes), focuses (24, 3 per default habit), microcopy (all UI strings). `apps-script/letters.seed.json` regenerated from letters.ts (11 rows).
Decisions:
- Strings with `{tokens}` ({n}, {name}, {date}) are filled by the caller. No logic in content files.
- Comeback letters have `unlock_day: 0` plus `comebackNumber` 1..3 in TS; the finished letter has `unlock_day: 76`. The seed JSON carries only {id, unlock_day, kind, title, body}, so the app maps comeback N by sheet order (letter-comeback-1..3).
- Level thresholds in levels.ts are display copies of SPEC §4; core stays the source of truth.
- Seal hints assume: perfect-week = 7 full days in a row; hydrated-week / early-riser = 7 full logs (not necessarily consecutive); halfway = reaching day 38. W1c: align predicates or send a request to change the hint.
- Routine/Focus/Letter types are declared locally (no import from core) to keep content standalone.
Test: temp tsconfig, `npx tsc` exit 0 for all 9 content files; structure check run (75 prompts with ids/days, seals ids exactly match the 24, names 2-3 words, gua sha totals 300/60). Greps for "!", em dash, curly quotes, emoji: no hits.
Gaps: letters are drafts for Nirsh to rewrite. Not run through the repo's real `tsc --noEmit` (scaffold lacks vite types installed state unverified).

## W1b Backend (done)
Built: apps-script/{Code.gs, appsscript.json, PROTOCOL.md, mock-server.mjs, letters.seed.json, inline-letters.mjs, tests/}, SETUP.md.
- SPEC §5 in full: 10 tabs, ping/auth.check/pull/push/calendar.sync, LWW (equal → incoming wins), server_updated_at stamped server-side, JSON cols stringified, unknown columns kept, batches ≤100 (atomic reject on bad op), lockout (10 fails/h), Log tab counts only.
- Calendar "75 Steady": morning+evening 15-min events, 7-day horizon, days 1..75 only, popup at start, idempotent, own events tagged; daily ~1am trigger refreshes from last payload so it stops after day 75.
- Notes typed by hand: onEdit stamps id/from/created_at/flags/timestamps; pasted rows healed on pull.
- Letters seeded from letters.seed.json (inlined into Code.gs via `node apps-script/inline-letters.mjs`; test fails if out of date).
- Mock server shares Code.gs serialisers via vm; extras: debug.state / debug.addNote / debug.reset. `MOCK_PORT=… APP_KEY=… node apps-script/mock-server.mjs`.
Test: `node --test 'apps-script/tests/*.test.mjs'` → 71 pass, 0 fail (mock over HTTP + real Code.gs in vm harness).
Decisions: settings go in a key/value Settings tab; lockout/key rules copied from Ketchup; calendar rotation avoids last 4 lines.
Gaps: never run on real Google (selfTest covers it on first deploy); calendar timezone follows appsscript.json (Asia/Dubai).
Requests: W1d, overwrite apps-script/letters.seed.json with real letters ({id, unlock_day, kind, title, body}; comeback letters use unlock_day 0), then run `node apps-script/inline-letters.mjs` and commit both files.

## W1c — scaffold, core, data (done)
Built: Vite/Preact/PWA scaffold (base /steady/, prompt SW, manifest, CSP + no-flash theme script), src/core (types, dates, score, seals ×24, levels, analytics, plan, defaults), src/data (db, outbox, sync, connect, csv, demo, store), src/brand.ts, placeholder main.tsx.
Test: `npx vitest run` → 14 files, 196 tests pass (stable over 3 runs); `npx tsc --noEmit` clean; `npm run build` ok (initial JS 5.06 KB gz, 19 precache entries).
API for UI: `createAppStore()` → `await store.init()`; signals habits/logs/days/workouts/body/journal/notes/letters/settings/progress/syncState/pending/today/canUndo; actions logHabit, setGentle, setFocusDone, saveWorkout/Body/Journal/Habit, dismissNote, updateSettings, undo, exportCSV/importCSV, syncNow, startAutoSync() (call once; returns cleanup), resetLocal. `core/analytics` + `core/plan` are pure helpers for Progress/Move.
Decisions: levels are by value (check habits are full when ticked; min only by explicit tap). Streak: steady ≥60% of expected habits (min counts), grace leaf per 7-streak (cap 3) is spent by a missed/partial day, gentle days with ≥2 logged keep the streak. Today never breaks a streak while open. Comeback (+25 XP) is the first qualifying day after a broken day, including after a late start. Archiving a habit drops it from every day. Water is stored in ml, sleep in minutes.
Settings sync as strings (arrays JSON); syncUrl/syncKey/lastSyncAt never leave the device. Pull never overwrites a row with an unsent local edit. Photos are not in the store yet (local-only, W2c can use store.db directly).
Demo: `createAppStore('?demo=1&day=N')`, in-memory, deterministic, day 38 lands on the real today.
Gaps: Playwright e2e not run (no UI yet); sync tested against fetch mocks only (W1b mock-server not wired in); no Lighthouse run.
Requests: none.

## W1a Brand + art (done)
Built: fonts (Young Serif 400, Hanken Grotesk 400/500/600, OFL files) in public/fonts; src/styles/tokens.css + base.css; src/ui/icons.tsx (45 glyphs, `<Icon name size title>` + aliases like water/sleep/steps); src/ui/art/ {Leaf, SprigRing, LevelPlant, Seal, index.ts, art.css}; app icons in public/icons (favicon.svg, 32, 180, 192, 512, maskable 512); brand/{BRAND.md, wordmark.svg, brand-sheet.html, contrast.mjs}.
Use: import `Leaf, SprigRing, LevelPlant, Seal` from 'src/ui/art' (art.css is imported by the components). `.paper-bed` class gives herbarium cell texture. Theme via `data-theme` light|dark|auto on <html>.
Decisions:
- Pairing A (Young Serif + Hanken Grotesk): warm, and Hanken digits are tabular. `.num` turns on tnum for Young Serif.
- Light `--sage` fill is 1.89:1 on page, so leaves never rely on fill: outline `--leaf-edge` is 3.69:1. Missed leaf is quiet outline, never red.
- New tokens beyond brief: `--seal-ink`, `--deboss-hi/lo` (seal glyph + locked deboss).
- Seal glyphs are keyed by the 24 ids in src/content/seals.ts; unknown ids fall back to a hash.
Tests (real): `node brand/contrast.mjs` 24 pairs per theme, 0 failing; `npx tsc --noEmit` no errors in src/ui or brand; sloplint on brand-sheet.html 0 FAIL / 0 WARN (render tier skipped: no puppeteer-core); headless Chrome shots at 1280 and 390, light and dark, reviewed with vision, two fix iterations (ring scale, plant sizes, seal glyph contrast, mobile overflow).
Gaps: no automated a11y/Lighthouse run on the sheet; mobile 390 dark second pass seen only once after the overflow fix; build sheet via `sh brand/build-sheet.sh` (esbuild, bundle files are untracked artifacts).

## Council 1 review (Orchestrator)
- [Orchestrator → w2a] SprigRing on Today: leaves currently crowd the ring interior. Place leaves on the OUTSIDE of the stem arc (alternating slight in/out but never covering the centre), ring ≥ 240px on phone, centre holds done/total + XP. You may edit src/ui/art/SprigRing.tsx (ownership transferred to w2a).
- [Orchestrator → all] Light-mode --sage fill is 1.89:1 on cream: never rely on sage fill alone to convey state; pair with outline/sage-deep or text.
- [Orchestrator → all] Seal hints for hydrated-week / early-riser / perfect-week mean "7 in a row" (core uses longest consecutive run).
- [Orchestrator → all] Comeback letters: unlock_day 0, ordered by id letter-comeback-1..3; finished letter unlock_day 76.

## W2b: Journey + Progress (branch w2b)
Built: src/screens/Journey (herbarium 75 leaves/5 chapters, level card, 24-seal cabinet, letters archive, day sheet with level edits via store.logHabit/setGentle), src/screens/Progress (Week/Month/All, headline + vs last, one completion chart, ranked habit bars, totals, body chart + table + add sheet, local photos + compare slider, week review), src/ui/charts (LineChart, Bars, RankedBars, CompareSlider).
Exports: `Journey({store})` from src/screens/Journey, `Progress({store})` from src/screens/Progress. W3 mounts them on #/journey and #/progress; they import their own CSS.
Decisions:
- Week tab = last 7 days (not calendar week) so Monday is never empty. Month = last 30 days. periodRange in Progress/useRange.ts.
- Photos: src/screens/Progress/photos.ts, own IndexedDB db "steady-photos" via idb-keyval; never in store/outbox/sync.
- Week review banner shows from day 7 on, every day until day 75; focus saved as settings.weeklyFocus[week+1]. UNVERIFIED: weeklyFocus key shape matches what W2c/Today reads, check at W3.
- Letters: unlock rule computed in Journey.tsx from progress (day >= unlock_day, comeback count, finished). Replace with a core helper if W1 adds one.
- Local primitives for W3 to swap for W2a ones: src/screens/Journey/local (LocalSheet, LocalSegmented, useLocalToast), .pg-btn/.pg-link in progress.css.
- Body sheet saves via store.saveBody; units converted in Progress/units.ts (stored metric).
Dev harness: src/screens/Progress/harness (not in build graph) mounts both screens for shots/e2e: `npx vite --host 127.0.0.1 --port 4322`.
Tests: tests/e2e/w2b-journey.spec.ts, w2b-progress.spec.ts (config tests/e2e/w2b.config.ts, needs the 4322 server): 11 pass, incl. axe + 320px overflow. Shots: node tests/shots/w2b.mjs -> shots/w2b/.
Gaps: sloplint render tier unavailable (no puppeteer-core): static 0 FAIL. Not on the default e2e config (screens not routed until W3). Lighthouse and JS budget not measured here (screens not in the entry bundle yet).
- [Orchestrator → w3] Journey seals cabinet is ~6,000px tall on phone (24 two-column story cards). Make it a compact medallion grid (4 cols @390, 3 @320, 6 @1280) showing seal + name only; tap opens a sheet with story/hint/date/progress. Letters list: collapse locked letters into one line "4 more letters unlock on days 45, 60, 75".
## W2c: Move, Journal, Settings
- Built: src/screens/Move (MoveScreen, Player, LogWorkoutSheet, helpers, move.css), Journal (JournalScreen, journal.css), Settings (SettingsScreen, HabitsEditor, settings.css). Each folder exports `MoveScreen` / `JournalScreen` / `SettingsScreen` ({ store }) from index.ts. W3 owns routing and the tab bar.
- Local primitives (W2a's were not on this branch): src/screens/Move/local/LocalUi.tsx + local-ui.css hold Button, ChipGroup, Segmented, Stepper, Switch, Field, Sheet, Toast, ScreenHead. Journal and Settings import them from there. W3: swap for src/ui primitives and delete that folder.
- Outside owned paths: src/data/store.ts gained `setMood(date, {mood?, energy?})` (journal mood/energy write to the day row). Please keep it when merging.
- Player is one generic step timer (PlayerSpec) for routines and Gua Sha; wall-clock deadlines, Wake Lock while running, haptic on step change. Routine finish opens the log sheet prefilled; Gua Sha finish calls logHabit(guasha) full or min (stopping after 60 s offers the minimum).
- Journal: autosave 700 ms debounce plus flush on blur and tab hide; mood and energy are word chips (no face icons exist). Archive grouped by chapter, search, detail sheet with edit.
- Settings: calendar sync on reminder save goes through rpc 'calendar.sync' only when connected and not demo. Changing start date asks first.
- Dev harness: tests/shots/harness.html + harness.tsx mount each screen on #/move, #/journal, #/settings (not in the app build). Serve with `npx vite --port 4323 --host 127.0.0.1`; `node tests/shots/w2c.mjs` writes shots/w2c/; `npx playwright test -c playwright.w2c.config.ts` runs the 3 specs.
- Gates: tsc clean, vitest 196/196, build OK, e2e 6/6 (headless).
- Sloplint on the harness build: 1 FAIL "overflow-x: clip on html and body" (base.css / index.html, not mine; W3 please add), render tier unavailable (no puppeteer-core).
- Gaps: no real-Google test of calendar.sync; Wake Lock and haptics unverifiable headless; Journal swap-prompt is random within the chapter.
- [Orchestrator → w3] Journal: prompt heading breaks "day-1" across lines — use a non-breaking hyphen (U+2011) in prompts.ts for "day-1"/"day 1"-style tokens, and `text-wrap: balance` on the prompt. Energy chips reuse mood words; give energy its own scale (e.g. Drained, Low, Steady, Good, Full) in microcopy.
- [Orchestrator → w3] Swap local primitives in src/screens/Move/local/ and src/screens/Journey/local/ for src/ui, delete those folders; keep store.setMood from w2c. Fix sloplint FAIL "overflow-x: clip on html/body" in the shell.
## W2a — Shell, Today, Onboarding (branch w2a)
- Built: src/app (hash router, shell with tab bar <900px / 240px rail >=900px, theme + PWA update prompt, onboarding guard, lazy screen loader that picks up src/screens/<Name>/index.tsx default exports), src/ui (Sheet, Toast, Button, Chip, Segmented, Stepper, EmptyState, NumberTween, haptics), src/screens/Today, src/screens/Onboarding.
- Shared store: `import { store } from 'src/app/store'` (createAppStore instance, started in main.tsx). Other screens: `export default` a component from src/screens/<Name>/index.tsx; routes: Journey, Move, Progress, Journal, Settings (opens inside a Sheet; render only the body).
- Toasts: `showToast(msg, {action?, duration?})` from src/ui/Toast; Undo toasts 6 s, plain 3.5 s. Sheet portals to body.
- Decisions: letters "seen" is device-local (localStorage steady-letters-seen); today's habit sheet saves one explicit value+level; tapping a row toggles full/none; Gentle toggle defaults reason 'low'.
- Cross-owner edit (W1a art): src/ui/art/SprigRing.tsx leaf scale 0.98/0.86/0.76 -> 0.66/0.56/0.5, inward-leaf angle and viewBox padding, so the 8-habit ring is legible with the figure in the centre. Please keep.
- Gates: tsc, vitest (196), build green; 8 Playwright specs in tests/e2e/w2a-*.spec.ts green (axe clean on Today + onboarding step 3). Shots: node tests/shots/w2a.mjs -> shots/w2a/.
- Gaps: sloplint --render unavailable (no puppeteer-core); static pass flags only a false positive (overflow-x: clip is in base.css, linter reads index.html only). Day-complete "press" uses Leaf press prop in the 7-day strip; no confetti by design. Lighthouse not run.
## Requests
- [w2a -> W1d] move Today strings in src/screens/Today/copy.ts (habitsTitle, stripTitle, noteFrom, etc.) into microcopy.ts.

## W3: integration, motion, polish
Built: Move/Journey `local/` primitive copies deleted; every screen now uses `src/ui` (Button, Chip/ChipGroup, Segmented, Stepper, Sheet, Toast) plus new `src/ui/kit.tsx` (Switch, Field, ScreenHead, useDebouncedCallback) and shared `.card/.screen/.input/.section-title` CSS. Sheet gained `full` and `dismissible` (Player). `src/app/undo.ts` = one Undo toast helper. Routes lazy (`screens/*/index.tsx` default exports). Celebrations: `Moments.tsx` + `MomentSheet.tsx` (comeback letter, chapter review, level-up with LevelPlant draw, seal stamp), logic in `momentLogic.ts`, seen ids in localStorage `steady-moments`; first run on a device records a baseline so old progress is never replayed. Offline banner, avatar dot on sync error/unauthorized, iOS Safari install card (Today, day 3+), font preloads, sheet rise 380 ms `cubic-bezier(.32,.72,0,1)`.
Decisions: `--muted` light darkened to #686A5E (brief value failed AA contrast). `isScriptUrl` also accepts http://127.0.0.1 so the mock server can be used (CSP already allowed it). Staging flags for shots, demo only: `?demo=1&moment=seal|level|chapter|comeback`, `&install=1`. Removed W2b/W2c harnesses and their specs/configs (their cases are covered by w3-flow axe/flow tests).
Real output: tsc clean; vitest 15 files / 199 tests pass; playwright 18 passed (onboarding, log to steady, reload persist, offline, mock sync round trip on :4331, axe 0 serious/critical on 6 routes, moment sheet); initial JS 108.8 KB raw / 42.2 KB gz; banned-pattern greps clean.
Gaps: Lighthouse not run; update-available toast relies on the existing registerSW wiring in App.tsx (not exercised e2e); stroke-draw of LevelPlant uses the art's `draw` prop, only verified visually under reduced motion; screenshots in shots/w3 (96) reviewed at 390 and 1280 for key screens only; tab fade is the existing `page-in`.

## W4 fix wave (src, tests, SPEC §4)
Built:
- Mechanics: neutral partial days, run halves on an uncovered miss, comeback +15, days pressed headline with rhythm secondary. SPEC §4 and unit tests updated first with the worked example verbatim.
- Seals: rolling 7-of-10 windows, rhythm streak seals, 9-of-15 chapter seals; hints and stories match predicates.
- Copy: letters, levels, chapters, prompts, microcopy, focuses rewritten per brief and humanizer pass. U+2011 in day-1.
- UI: segmented nowrap and "Minimum:" helper, 2-line subtitles, opaque full-height settings sheet, Move chip fade, journal chips as 5 columns, level moment balance and inset, onboarding Continue state and helper, chart right padding, sage week-review banner, one combined seal sheet, welcome-back once per day, value caps with note, n/40 counters, first-session Move card.
Tests (real): tsc clean; vitest 15 files / 207 passed; playwright 18 passed; build ok; persona run on 127.0.0.1:4350 has 0 console errors.
Decisions: demo mode shows only staged moments (sessionStorage once per session); persona "journal save" BUG is the script looking for a button, journal autosaves with Undo; "longname truncation" is the intended 40 cap, now with a counter.
Gaps: sloplint still reports FAILs I did not own or fix (missing Hallmark stamp on CSS files, no :focus-visible per-file in TSX, width transition on .level__bar). Not changed to avoid wide churn. Shots in shots/w4/ (320 dark, 390 light); reviewed most by vision, not every one.

- [Orchestrator → w5] Owner added 8 'reference' leaves (gold, lily, black-gold jewel, Mercedes, BMW, Middlesex, Spacers, marathon). W5b will add them after you — leave room for a 'reference' tier in the Specimen type and Field Guide groups.

- [Orchestrator → w5] Owner: the inside-joke slots should BE his references (gold, lily, jewel, Mercedes, BMW, Middlesex, Spacers, Dubai Mallathon). Do not invent joke placeholders; W5b replaces them.

## W5 Specimens (done)
- Built: 40 species (30 chapter, 10 specials), plate-quality SVG in a lazy chunk (11 KB gz); Herbarium shows species per pressed cell; SpecimenSheet; Field guide (chapter filters, ghosts); Today strip presses the real leaf + "A rare one" line; Specimens tab in Code.gs (seed, pull, selfTest, mock-server, SETUP.md); SPEC section "Specimens".
- Decisions: per W5b note, no joke placeholders. Types and Sheet carry a "just-ours" tier (`OURS_SLOTS`, `buildCatalog`, `kind: 'ours'`), empty until rows exist. Therefore the demo shows no joke leaf on day 27 (day 27 is grace-covered in the demo anyway).
- Decisions: count is 40 built-ins (30 + 10 specials), not 45. Added tokens `--bloom-blue`, `--bloom-cream` to tokens.css for the flower accents. Field guide cards drop aria-label when found so the name matches visible text (axe label-content-name-mismatch). `.journey` grid column is `minmax(0, 1fr)` so the filter row cannot widen the page.
- Gate: tsc clean, vitest all pass, build ok (initial JS 44.6 KB gz), `node --test apps-script/tests` 75 pass, playwright w5-specimens 4 tests (axe clean), shots in shots/w5/.
- Gaps: plates are procedural, not hand-traced; several chapter-1 leaves (bay, willow, mint) are close cousins by design. sloplint reports file-scope FAILs for CSS files without a Hallmark stamp or focus-visible rules, same as every other CSS file here.

## W5b Reference leaves (done)
- Replaced the W5 joke placeholders (none were bundled in code; only the 'A private one' fallback name and copy remained) with nine "Just ours" leaves: lily 18, mallathon 26, spacers 34, middlesex 41, bmw 48, finsandfurs 52, mercedes 57, jewel 64, goldleaf 72. Text is `draft: true` in src/content/specimens.ts and editable on the Sheet (Code.gs seed re-inlined, 49 specimens).
- Art: src/ui/art/species/refs.ts (+ `.sp-*` kinds in species.css). References live in veins, colour and shape: foil sheets, lily bloom, black leaf with gold veins and faceted gem, silver leaf with ringed three-point star, quartered round leaf, notebook page, architectural cutouts, stitched MALLATHON '26 patch, fish-tail leaf with paw print. No logos copied.
- Love: src/content/loveNotes.ts (75 notes, 15 per chapter, none repeats within a chapter). `loveNoteFor(day)` in core. Shown as a pressed card under the Today strip (src/screens/Today/Pressed.tsx, replaces the strip's rare line) and as "From Nirsh" on the specimen sheet. Specials' descriptions each carry a love line. Field Guide footer line, "Just ours" filter ("Very rare" now means the ten specials).
- Decisions: Field Guide ghost cards for ours drop the aria-label (axe label-content-name-mismatch on "Just ours"); the demo needed no change (day 38 collects lily, mallathon, spacers; day 75 all nine).
- Tests: vitest 228 pass, playwright 22 pass, tsc clean, build ok. Shots: shots/w5b/ (nine sheets at 390 light and 320 dark, contact sheets, Today). tests/shots/w5b.mjs.
- Gaps: jewel leaf is thin on dark plates (gold veins carry it). Notes are draft copy for Nirsh to rewrite.

## W6 The Mandala
Built: five-ring mandala from the real specimens (15 leaves + 15-leaf echo via <use>, hairline outlines for unpressed days, gold hairlines + seed rings), chapter moment (~4.5s, text cues at 3.3s) and finale (~10.4s: rings assemble, engraving draws, 5-layer 3/5/8/13/21 bloom, stamens, pollen, outer ring turns once over 20s). Tap skips. Reduced motion: opacity crossfade only.
- src/ui/art: Mandala.tsx, mandalaGeometry.ts, mandalaMotion.ts (Web Animations, transform/opacity only), FinaleBloom.tsx, mandala.css. src/screens/Moments: MandalaMoment (chapter / finale / full view + replays), wallpaper.ts, useMandalaLeaves.
- Wired: Moments.tsx renders MandalaMoment for chapter + new 'finale' moment (momentLogic.finaleDue; MomentSheet keeps the chapter review, reachable via "Write your review"). Journey: MandalaCard (frames only drawn rings so it grows). Demo: ?demo=1&mandala=1..5|finale (&replay=1 to re-show).
- Decisions: bloom has 5 layers (one per chapter colour) rather than 3; bud is sage, gold stays for the finale; wallpaper name uses settings.name, fallback BRAND.userNickname; finale button is the day-75 letter.
Tests (real): tsc clean; vitest 235/235 (8 new geometry); playwright w6-mandala 6/6 (chapter, finale skip, wallpaper PNG 1290x2796, reduced motion, Journey card + axe, axe moment/finale). Full e2e: 26 pass; w2a-today axe failure pre-exists (same on stash of my work); onboarding flaked once in parallel, passes alone. Initial JS 45.3 KB gz (mandala lazy).
Perf: headless Chromium here can't hit 60fps even for a trivial rotate (median 50ms); mandala chapter median 33ms, p95 67ms at CPU 1x and 4x. Not a valid mid-phone proof; needs a real-device check.
Gaps: Journey "Replay the finale" unverified in e2e (demo day=75 doesn't press day 75); WebM/frames in shots/w6; no real-device trace.
