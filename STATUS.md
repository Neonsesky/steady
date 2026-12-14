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
