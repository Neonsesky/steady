import { useEffect, useState } from 'preact/hooks';
import { chapterOfSpecies, kindOf } from 'src/core/specimens';
import type { Layer } from './species/kit';
import './species.css';

type Loaded = typeof import('./species/index');
let loaded: Loaded | null = null;
let pending: Promise<Loaded> | null = null;
const waiters = new Set<() => void>();

/** The drawings are code-split: only screens that show a species pay for them. */
export function loadSpecies(): Promise<Loaded> {
  if (loaded) return Promise.resolve(loaded);
  pending ??= import('./species/index').then((m) => {
    loaded = m;
    waiters.forEach((w) => w());
    return m;
  });
  return pending;
}

export interface SpeciesProps {
  id: string;
  /** Width in px. Height follows at 1.3 x. */
  size?: number;
  /** Softer, for a gentle day. */
  soft?: boolean;
  /** Settle in like a pressed leaf. */
  press?: boolean;
  /** Foil sheen pass (specials, first open). */
  sheen?: boolean;
  /** Plate rendering: paper shadow and a little more of everything. */
  plate?: boolean;
  /** Draw as an unfound silhouette. */
  ghost?: boolean;
  title?: string;
  class?: string;
}

export function tierOf(id: string): 1 | 2 | 3 | 4 | 5 | 6 {
  const c = chapterOfSpecies(id);
  return c ?? 6;
}

let uid = 0;

export function Species({ id, size = 40, soft, press, sheen, plate, ghost, title, class: cls }: SpeciesProps) {
  const [mod, setMod] = useState<Loaded | null>(loaded);
  useEffect(() => {
    if (mod) return;
    const w = () => setMod(loaded);
    waiters.add(w);
    void loadSpecies();
    return () => { waiters.delete(w); };
  }, [mod]);

  const tier = tierOf(id);
  const kind = kindOf(id);
  const layers: Layer[] = mod ? mod.layersFor(id) : [];
  const gid = `spg${++uid}`;
  const hasFoil = layers.some((l) => l.k === 'goldfill');
  const classes = ['sp', `sp--t${tier}`, `sp--${kind}`, soft ? 'sp--soft' : '', press ? 'sp--press' : '', sheen ? 'sp--sheen' : '', plate ? 'sp--plate' : '', ghost ? 'sp--ghost' : '', cls ?? '']
    .filter(Boolean).join(' ');
  const body = layers.map((l, i) => <path key={i} class={`sp-${l.k}`} d={l.d} />);
  const shadow = layers.filter((l) => l.k === 'fill' || l.k === 'goldfill' || l.k === 'stem');
  return (
    <svg
      class={classes}
      width={size}
      height={Math.round(size * 1.3)}
      viewBox="0 0 100 130"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : 'true'}
      focusable="false"
    >
      {hasFoil && (
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="var(--gold-hi)" />
            <stop offset="0.5" stop-color="var(--gold)" />
            <stop offset="1" stop-color="var(--gold-lo)" />
          </linearGradient>
        </defs>
      )}
      <g class="sp__art" style={hasFoil ? { '--sp-foil': `url(#${gid})` } as never : undefined}>
        {!ghost && size >= 28 && (
          <g class="sp__shadow" transform="translate(1.6 2.2)" aria-hidden="true">
            {shadow.map((l, i) => <path key={i} class={l.k === 'stem' ? 'sp-stem' : ''} d={l.d} />)}
          </g>
        )}
        {body}
      </g>
    </svg>
  );
}
