# 75 Steady: design brief (binding for every worker)

Stack of skills applied: uiux-stack, which means unslop's 9 passes, impeccable, emil-design-eng, make-interfaces-feel-better, mobile-native, hallmark sloplint, taste-skill and the golden ratio. The owner pre-approved this: just do it, no check-ins.

## Direction (unslop's 5 lines)
- **Product.** A 75-day habit journey for Fatima that rewards showing up, not being perfect.
- **Character.** Calm, encouraging, quietly proud.
- **World.** A morning ritual by a window: linen, a pressed-flower herbarium book, sage leaves, ceramic, a brass/gold foil stamp.
- **Moments.**
  - (1) **The sprig ring** on Today: a hand-drawn sage sprig that curves into a ring, one leaf per habit, and fills as she logs.
  - (2) **The Herbarium** on Journey: 75 pressed leaves in 5 chapter rows.
  - These two get the richness: real leaf shapes, vein lines, subtle paper texture inside the cell only, and gold foil for seals.
- **Signature.** The pressed leaf. It is the day marker, the streak unit (grace = a spare leaf) and the favicon. Use it only for those things and nowhere else.

## Colour
"Two quiet colours + one loud": cream and sage are quiet, muted gold is loud and reserved for **rewards only** (XP gained, seals, level, streak number). The primary action uses deep sage ink, not gold.

| Token | Light | Dark (night garden, not grey) |
|---|---|---|
| `--bg` | #F5F0E6 cream | #161A15 |
| `--surface` | #FFFFFF | #1E231C |
| `--surface-2` | #EFE9DC | #262C23 |
| `--ink` | #2A2B25 | #ECE8DE |
| `--ink-2` | #5C5F55 | #B9B8AC |
| `--muted` | #8A8C80 (large text and meta only, check AA) | #8D8F84 |
| `--line` | ink at 8% | ink at 10% |
| `--sage` | #A8B5A0 (fills, leaves, never text) | #8E9C86 |
| `--sage-ink` | #4F5F49 (primary buttons, links, text-on-cream accent, ≥ 4.5:1) | #B7C4AE |
| `--sage-soft` | #DDE3D7 | #2C3428 |
| `--gold` | #C4A36A (foil, large numerals, seals) | #D2B47E |
| `--gold-ink` | #8A6A2E (gold as small text, ≥ 4.5:1) | #E0C490 |
| `--rose` (missed/danger, toned down) | #B0756A | #C98F84 |

No hue gradients. A gold foil is the only gradient allowed: a tone-only sheen within gold, used on seals. No glows, no coloured shadows, no glass/backdrop-filter, no violet/lavender, no pink-gradient wellness cliché.

## Type
- One UI sans plus one display serif for numerals and headings. Self-hosted woff2 under OFL or the free ITF licence.
- **Banned:** Inter, Fraunces, Instrument Serif, Poppins, Montserrat, Playfair, DM Serif, Cormorant.
- Candidates for the brand worker to test:
  - Display: Gambetta, Zodiak, Erode, Gloock, Young Serif, Newsreader Display.
  - Sans: General Sans, Hanken Grotesk, Figtree, Onest, Instrument Sans.
- The display face carries "Day 38" and big figures with `tabular-nums`.
- Weights are 400/500 (600 is rare). Sentence case. No uppercase tracked eyebrows, no italic emphasis.
- Golden-ratio type scale: 13, 16, 20.4, 26, 33, 42, 54, 68. Body is 16/1.6.

## Space, radius, layout
- Spacing (φ): 4, 6, 10, 16, 26, 42, 68, 110 (+8 for in-control nudges).
- Card padding is 16–26 on mobile. Radii: 6 tags, 10 controls, 16 cards, 26 sheets/panels. Nested radius = outer − padding.
- Touch targets ≥ 44px. Habit rows are 56px with one gap value throughout.
- Mobile first. QA at 320 (smallest), 390 and 1280. Desktop gets a side rail of 240px, content capped at 1120, Today as 2 columns at 1.618:1.
- Bottom tab bar has 5 tabs (Today, Journey, Move, Progress, Journal), line icons with labels, and respects the safe area.

## Icons and illustration
- One hand-drawn line set on a 24 grid, 1.5 stroke, round caps. Habits get their own glyphs: moon (sleep), glass (water), footprints (steps), dumbbell/body (move), bowl (nourish), gua sha stone, book, pen.
- No emoji anywhere in the UI.
- Illustration is limited to the leaves, the sprig, the 10 level plants (single-line botanical drawings, pressed-specimen style) and the seals. All are inline SVG made in code, not generated raster.

## Motion
- One curve, `cubic-bezier(.22,1,.36,1)`. Controls take 120–180ms, entrances 300–500ms, and the celebration press takes 600ms.
- Habit tick: the leaf fills from the stem with stroke-dashoffset + fill-opacity, plus a 10ms haptic (`navigator.vibrate`) where supported.
- Steady day: the leaf presses into the herbarium (scale .96→1 + an ink spread).
- Seal: stamps in with one gold sheen. Level up: a sheet.
- Numbers tween. No loops, no pulse, no bounce, no hover lifts.
- Hover changes colour/surface only. Press is scale .97.
- `prefers-reduced-motion` switches everything to opacity fades.

## Copy (humanizer + unslop)
- Plain, warm and specific. No exclamation marks in UI chrome, no hype words, no "Welcome back 👋". The Today title is "Day 38 · Strength".
- Missed days are never shamed: "Yesterday's leaf is still there. Pick up today."
- Letters and notes from Nirsh: written in his voice, short, warm and a little playful, in first person, signed "Nirsh". Running thread: he asks for her attention too — he hopes the app never takes time away from them and that she keeps showing up for "us" as well as herself. Say it warmly and playfully, never as guilt. Drafts are flagged in `content/letters.ts` with `draft: true` so he can swap in his own words.
- Numbers use one format: "2.5 L", "10,000 steps", "7 h 30 m".

## Verification greps (every wave)
There must be no `backdrop-filter`, `transition: all`, `text-transform: uppercase`, `font-weight: [7-9]00`, `linear-gradient(` outside `seal`, emoji in `src/**/*.tsx`, `!` in UI strings, `animate-`/`infinite`.
