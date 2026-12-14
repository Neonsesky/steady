import { render } from 'preact';
import { Icon, ICON_NAMES } from '../src/ui/icons';
import { Leaf, SprigRing, LevelPlant, Seal, LEVEL_NAMES } from '../src/ui/art';
import type { LeafState } from '../src/ui/art';
import { seals } from '../src/content/seals';

const states: { s: LeafState; label: string }[] = [
  { s: 'full', label: 'Full' },
  { s: 'steady', label: 'Steady' },
  { s: 'gentle', label: 'Gentle' },
  { s: 'partial', label: 'Partial' },
  { s: 'grace', label: 'Grace' },
  { s: 'missed', label: 'Missed' },
  { s: 'future', label: 'Future' },
];

const swatches = [
  ['bg', 'Page'], ['surface', 'Card'], ['surface-2', 'Sunk'], ['paper', 'Paper'],
  ['ink', 'Ink'], ['sage', 'Sage'], ['sage-deep', 'Sage deep'], ['sage-ink', 'Sage ink'],
  ['gold', 'Gold'], ['gold-ink', 'Gold ink'], ['rose', 'Rose'], ['rose-ink', 'Rose ink'],
];

const dayState = (d: number): LeafState => {
  if (d > 52) return 'future';
  if (d === 52) return 'partial';
  if ([9, 23, 37].includes(d)) return 'missed';
  if ([14, 15, 30, 44].includes(d)) return 'gentle';
  if (d === 31) return 'grace';
  if (d % 7 === 0) return 'full';
  return 'steady';
};

const habits = [
  { icon: 'glass', name: 'Water', meta: '2.5 L', done: true },
  { icon: 'footprints', name: 'Steps', meta: '10,000', done: true },
  { icon: 'dumbbell', name: 'Move', meta: '45 min', done: false },
  { icon: 'book', name: 'Read', meta: '10 pages', done: true },
  { icon: 'moon', name: 'Sleep', meta: '7 h', done: false },
];

function TodayCard() {
  const lv = habits.map((h, i) => ({ level: h.done ? 'full' as const : i === 2 ? 'min' as const : 'none' as const }));
  return (
    <article class="card today" aria-label="Today sample">
      <header class="today__head">
        <div>
          <p class="today__day"><span class="num">Day 38</span> of 75</p>
          <h3>A steady one so far</h3>
        </div>
        <SprigRing leaves={lv} size={112} />
      </header>
      <ul class="today__list">
        {habits.map((h) => (
          <li class={`habit${h.done ? ' habit--done' : ''}`}>
            <span class="habit__icon"><Icon name={h.icon} size={22} /></span>
            <span class="habit__name">{h.name}</span>
            <span class="habit__meta tnum">{h.meta}</span>
            <span class="habit__check">{h.done ? <Icon name="check" size={18} /> : null}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}

function Sheet() {
  return (
    <main class="sheet">
      <header class="hero">
        <img class="hero__mark" src="../public/icons/favicon.svg" width="72" height="72" alt="" />
        <h1>75 Steady</h1>
        <p class="lede">A gentle seventy-five days. Young Serif for the moments, Hanken Grotesk for everything you read twice.</p>
      </header>

      <section aria-labelledby="s-colour">
        <h2 id="s-colour">Colour</h2>
        <p class="note">Two quiet colours, sage and paper. One loud one, gold, kept for seals and rewards.</p>
        <ul class="swatches">
          {swatches.map(([v, n]) => (
            <li><span class="sw" style={{ background: `var(--${v})` }} /><b>{n}</b><code>--{v}</code></li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="s-type">
        <h2 id="s-type">Type</h2>
        <div class="type">
          <p style={{ font: 'var(--fs-8)/1.05 var(--font-display)' }}>Day 38</p>
          <p style={{ font: 'var(--fs-6)/1.1 var(--font-display)' }}>Pressed, not perfect</p>
          <p style={{ font: 'var(--fs-4)/1.2 var(--font-display)' }}>You came back. The leaf was waiting.</p>
          <p style={{ font: '500 var(--fs-3)/1.4 var(--font-sans)' }}>Today you drank 2.5 L and walked 8,412 steps.</p>
          <p style={{ font: 'var(--fs-2)/1.6 var(--font-sans)', maxWidth: '62ch' }}>A rest day is part of the plan. Nothing here counts against you, and the garden keeps what you grew.</p>
          <p style={{ font: 'var(--fs-1)/1.5 var(--font-sans)', color: 'var(--ink-2)' }}>Saved on this phone. Synced a minute ago.</p>
        </div>
      </section>

      <section aria-labelledby="s-icons">
        <h2 id="s-icons">Icons</h2>
        <ul class="icons">
          {ICON_NAMES.map((n) => (
            <li><Icon name={n} size={24} /><span>{n}</span></li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="s-leaf">
        <h2 id="s-leaf">Leaf</h2>
        <ul class="states">
          {states.map(({ s, label }) => (
            <li class="paper-bed cell"><Leaf state={s} day={12} size={64} /><span>{label}</span></li>
          ))}
        </ul>
        <h3>Partial fill</h3>
        <ul class="states">
          {[0.15, 0.35, 0.5, 0.75, 0.9].map((f) => (
            <li class="paper-bed cell"><Leaf state="partial" fill={f} day={20} size={52} /><span class="tnum">{Math.round(f * 100)}%</span></li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="s-herb">
        <h2 id="s-herb">Herbarium</h2>
        <p class="note">Day 52 of 75. Every leaf is seeded by its day, so no two match.</p>
        <ol class="herb">
          {Array.from({ length: 75 }, (_, i) => i + 1).map((d) => (
            <li class="paper-bed herb__cell"><Leaf state={dayState(d)} day={d} size={30} title={`Day ${d}`} /></li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="s-sprig">
        <h2 id="s-sprig">Sprig ring</h2>
        <ul class="sprigs">
          <li><SprigRing size={200} leaves={Array.from({ length: 8 }, () => ({ level: 'full' as const }))} /><span>All eight</span></li>
          <li><SprigRing size={200} leaves={[...Array(5)].map(() => ({ level: 'full' as const })).concat([{ level: 'min' as const }, { level: 'min' as const }, { level: 'none' as const }] as never)} /><span>Five and two minimums</span></li>
          <li><SprigRing size={200} leaves={[{ level: 'full' }, { level: 'none' }, { level: 'none' }, { level: 'none' }, { level: 'none' }, { level: 'none' }, { level: 'none' }, { level: 'none' }]} /><span>Just begun</span></li>
        </ul>
      </section>

      <section aria-labelledby="s-plants">
        <h2 id="s-plants">Level plants</h2>
        <ul class="plants">
          {LEVEL_NAMES.map((n, i) => (
            <li class="paper-bed cell"><LevelPlant level={i} size={92} /><span>{i + 1}. {n}</span></li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="s-seals">
        <h2 id="s-seals">Seals</h2>
        <ul class="seals">
          {seals.map((s) => (
            <li><Seal id={s.id} size={92} title={s.name} /><span>{s.name}</span></li>
          ))}
        </ul>
        <h3>Locked</h3>
        <ul class="seals">
          {seals.slice(0, 6).map((s) => (
            <li class="locked-cell"><Seal id={s.id} earned={false} size={92} title={`${s.name}, locked`} /><span>{s.name}</span></li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="s-card">
        <h2 id="s-card">Today card</h2>
        <TodayCard />
      </section>
    </main>
  );
}

const theme = new URLSearchParams(location.search).get('theme') ?? 'light';
document.documentElement.dataset.theme = theme;
render(<Sheet />, document.getElementById('app')!);
