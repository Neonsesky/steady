# 75 Steady brand

A pressed-herbarium notebook for a gentle 75 days. Warm paper, sage, a little gold kept for rewards. Quiet by default, a small flourish when a day is pressed.

## Fonts

Tested on `brand/board.html` (headless render, `brand/shots/fonts-board.png`):

- A. Young Serif + Hanken Grotesk (chosen)
- B. Gloock + Figtree
- C. Newsreader + Instrument Sans

Why A: Young Serif has a soft, slightly wonky warmth that reads as a hand-set specimen label, not a magazine. Gloock was too high-contrast and formal; Newsreader too editorial for a journal that should feel kind. Hanken Grotesk's digits are tabular by default (every digit is 560 units wide), which matters for "2.5 L", "10,000" and "Day 38" lists that update live. Young Serif is proportional but has `tnum`, and `.num` in `base.css` switches it on for figures.

Self-hosted, latin subset, from Fontsource (OFL 1.1). Files and licences in `public/fonts/`: Young Serif 400; Hanken Grotesk 400, 500, 600. Total 76 KB. No runtime third-party requests.

## Colour

Two quiet colours (paper, sage), one loud (gold, seals and rewards only). Rose is only for the rare destructive action, never for a missed day. Every colour is a token in `src/styles/tokens.css`; light, `[data-theme=dark]` ("night garden"), and `prefers-color-scheme` when the theme is `auto`.

Scale is golden ratio: type 13, 16, 20.4, 26, 33, 42, 54, 68; space 4, 6, 10, 16, 26, 42, 68, 110; radii 6, 10, 16, 26. One easing curve, `cubic-bezier(.22,1,.36,1)`; controls 120-180 ms, entrances 300-500 ms, the celebration press 600 ms.

Light leaf fill: `--sage` on the page is 1.89:1, so the leaf is never read by its fill alone. The outline uses `--leaf-edge` (3.69:1 on page) and the fill is decoration. This is deliberate and checked below.

## Contrast (WCAG, `node brand/contrast.mjs`)

Text needs 4.5, non-text 3. `--muted` is for large text, icons and meta glyphs only.

Light: ink/bg 12.57, ink/surface 14.28, ink-2/bg 5.74, ink-2/surface-2 5.39, sage-ink/bg 6.03, sage-ink/surface 6.85, on-sage on sage-ink 6.85, gold-ink/bg 5.05, gold-ink/surface-2 4.74, rose-ink/bg 4.94, muted/bg 3.64, leaf-edge/bg 3.69, leaf-edge/paper 3.95, focus/bg 6.03.

Dark: ink/bg 14.39, ink-2/bg 8.82, sage-ink/bg 9.66, on-sage on sage-ink 9.66, gold-ink/bg 10.45, rose-ink/bg 8.08, muted/bg 5.36, leaf-edge/bg 8.36, focus/bg 9.66.

Result: 0 failing in both themes (24 pairs each).

## Icons

`src/ui/icons.tsx`: 24 grid, 1.5 stroke, round caps and joins, currentColor. `<Icon name size title />`. Habit aliases (sleep, water, steps, strength, nourish, stone, read) resolve to glyphs. A streak is a leaf, never a flame; there are no stars.

## Art (`src/ui/art/`)

- `Leaf`: seeded botanical shape per day, midrib and veins. States full, steady, gentle (narrower, drooping), partial (outline, fill rises from the stem), missed (quiet outline, never red), future (dotted), grace (stitched gold edge). `press` plays the 600 ms settle.
- `SprigRing`: sage stem curling into an almost-closed ring, up to 10 leaves; full = filled, min = half, none = outline. `--progress` and per-leaf `--fill` animate by CSS.
- `LevelPlant`: ten single-line specimens, Seed to Steady, one stroke weight. `--draw` animates the line in.
- `Seal`: the only gradient in the product, tone-only gold. Earned = foil with beaded rim and a glyph; locked = blind deboss. 24 glyphs, one per seal id in `src/content/seals.ts`. `stamp` plays press and one sheen.

All motion has `prefers-reduced-motion` fallbacks. Art uses only tokens (`--sage`, `--gold*`, `--seal-ink`, `--deboss-*`).

## Assets

`public/icons/`: `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (mark inside the central 74%). Wordmark: `brand/wordmark.svg` (outlined Young Serif, paths only).

## Sheet

`sh brand/build-sheet.sh`, then open `brand/brand-sheet.html` (add `?theme=dark` for dark). Screenshots go to `brand/shots/` and are not committed. Sloplint: 0 FAIL.
