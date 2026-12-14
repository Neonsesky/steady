// WCAG contrast check against src/styles/tokens.css. Run: node brand/contrast.mjs
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const block = (re) => { const m = css.match(re); return Object.fromEntries([...m[1].matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((x) => [x[1], x[2]])); };
const themes = { light: block(/^:root \{([\s\S]*?)\n\}/m), dark: block(/^\[data-theme="dark"\] \{([\s\S]*?)\n\}/m) };
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// [fg, bg, need, role]
const pairs = [
  ['ink', 'bg', 4.5, 'body text'], ['ink', 'surface', 4.5, 'body on card'], ['ink', 'surface-2', 4.5, 'body on inset'],
  ['ink-2', 'bg', 4.5, 'secondary text'], ['ink-2', 'surface', 4.5, 'secondary on card'], ['ink-2', 'surface-2', 4.5, 'secondary on inset'], ['ink-2', 'sage-soft', 4.5, 'secondary on sage wash'],
  ['sage-ink', 'bg', 4.5, 'link / accent text'], ['sage-ink', 'surface', 4.5, 'accent on card'], ['sage-ink', 'surface-2', 4.5, 'accent on inset'], ['sage-ink', 'sage-soft', 4.5, 'accent on sage wash'],
  ['on-sage', 'sage-ink', 4.5, 'primary button label'],
  ['gold-ink', 'bg', 4.5, 'gold small text'], ['gold-ink', 'surface', 4.5, 'gold text on card'], ['gold-ink', 'surface-2', 4.5, 'gold text on inset'],
  ['rose-ink', 'bg', 4.5, 'destructive text'], ['rose-ink', 'surface', 4.5, 'destructive on card'],
  ['muted', 'bg', 3, 'large text / icons / meta glyphs only'], ['muted', 'surface', 3, 'large text / icons only'],
  ['leaf-edge', 'bg', 3, 'non-text: leaf outline vs page'], ['leaf-edge', 'surface', 3, 'non-text: leaf outline on card'], ['leaf-edge', 'paper', 3, 'non-text: leaf outline on herbarium paper'],
  ['focus', 'bg', 3, 'focus ring'], ['focus', 'surface', 3, 'focus ring on card'],
];
let fail = 0; const out = [];
for (const [name, t] of Object.entries(themes)) {
  out.push(`\n${name}`);
  for (const [f, b, need, role] of pairs) {
    if (!t[f] || !t[b]) continue;
    const r = ratio(t[f], t[b]); const ok = r >= need; if (!ok) fail++;
    out.push(`  ${ok ? 'PASS' : 'FAIL'}  ${f.padEnd(9)} on ${b.padEnd(10)} ${r.toFixed(2).padStart(5)}  (need ${need})  ${role}`);
  }
}
console.log(out.join('\n')); console.log(`\n${fail} failing`); process.exit(fail ? 1 : 0);
