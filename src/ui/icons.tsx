import type { JSX } from 'preact';

/**
 * One line set: 24 grid, 1.5 stroke, round caps and joins, no fills.
 * Colour comes from currentColor. Decorative by default; pass `title` to name it.
 * Streaks use `leaf`, never a flame or a star.
 */

type Glyph = () => JSX.Element;

const G: Record<string, Glyph> = {
  // --- Tabs ---
  today: () => (
    <>
      <path d="M3.5 17.5h17" />
      <path d="M7.4 17.5a4.6 4.6 0 0 1 9.2 0" />
      <path d="M12 6.5v2M5.2 10.2l1.4 1.3M18.8 10.2l-1.4 1.3M2.8 14h1.8M19.4 14h1.8" />
      <path d="M8.5 21h7" />
    </>
  ),
  journey: () => (
    <>
      <path d="M12 6.6C10 5 7 4.6 3.5 5.2v12.5c3.5-.6 6.5-.2 8.5 1.5 2-1.7 5-2.1 8.5-1.5V5.2C17 4.6 14 5 12 6.6Z" />
      <path d="M12 6.6v12.6" />
    </>
  ),
  move: () => (
    <>
      <circle cx="15.2" cy="4.8" r="1.8" />
      <path d="M12.6 8.8 9.8 12.6l3.9 2.5-.9 5.4" />
      <path d="M9.8 12.6 6.5 11.4M10.6 11.9l4.2-.9 2.6 2.7" />
      <path d="m13.7 15.1 3.2 1.4.4 3.7" />
    </>
  ),
  progress: () => (
    <>
      <path d="M3.8 20.5h16.4" />
      <path d="M6.5 20v-5.2M12 20V9.5M17.5 20V4.5" />
    </>
  ),
  journal: () => (
    <>
      <path d="M16.2 3.8a2.1 2.1 0 0 1 3 0l1 1a2.1 2.1 0 0 1 0 3L8.4 19.7 3.6 21l1.2-4.8z" />
      <path d="m14.2 5.8 4 4" />
    </>
  ),
  settings: () => (
    <>
      <path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="12" r="2" />
      <circle cx="17" cy="17" r="2" />
    </>
  ),

  // --- Actions ---
  plus: () => <path d="M12 5v14M5 12h14" />,
  check: () => <path d="m5 12.6 4.4 4.4L19 7.2" />,
  close: () => <path d="M6 6l12 12M18 6 6 18" />,
  'chevron-left': () => <path d="M14.5 5.5 8 12l6.5 6.5" />,
  'chevron-right': () => <path d="M9.5 5.5 16 12l-6.5 6.5" />,
  'chevron-down': () => <path d="M5.5 9.5 12 16l6.5-6.5" />,
  edit: () => (
    <>
      <path d="M4 20l1-4.4L16.4 4.2a2.1 2.1 0 0 1 3 3L8 18.6z" />
      <path d="m14.4 6.2 3 3" />
    </>
  ),
  trash: () => (
    <>
      <path d="M4.5 6.6h15" />
      <path d="M9.4 6.6V4.4h5.2v2.2" />
      <path d="m6.4 6.6 1 13h9.2l1-13" />
      <path d="M10.2 10.5v6M13.8 10.5v6" />
    </>
  ),
  undo: () => (
    <>
      <path d="M8.6 4.8 4.4 9.2l4.2 4.2" />
      <path d="M4.6 9.2h8.4a5.4 5.4 0 0 1 0 10.8H9" />
    </>
  ),
  more: () => (
    <>
      <circle cx="5.5" cy="12" r=".6" />
      <circle cx="12" cy="12" r=".6" />
      <circle cx="18.5" cy="12" r=".6" />
    </>
  ),

  // --- System ---
  sync: () => (
    <>
      <path d="M19.4 10.8A7.6 7.6 0 0 0 5.9 7.6" />
      <path d="M5.2 3.8v4.2h4.2" />
      <path d="M4.6 13.2a7.6 7.6 0 0 0 13.5 3.2" />
      <path d="M18.8 20.2V16h-4.2" />
    </>
  ),
  'cloud-off': () => (
    <>
      <path d="M8.2 7.4A5 5 0 0 1 17 9.2a3.8 3.8 0 0 1 2.4 6.6" />
      <path d="M17.6 18.6H7a4 4 0 0 1-1.2-7.8" />
      <path d="m3.8 3.8 16.4 16.4" />
    </>
  ),
  bell: () => (
    <>
      <path d="M6 16.8V11a6 6 0 0 1 12 0v5.8l1.6 1.7H4.4z" />
      <path d="M10 21a2.2 2.2 0 0 0 4 0" />
    </>
  ),
  download: () => (
    <>
      <path d="M12 4v11.2M7.4 10.8 12 15.4l4.6-4.6" />
      <path d="M4.5 16.5v2.2a1.8 1.8 0 0 0 1.8 1.8h11.4a1.8 1.8 0 0 0 1.8-1.8v-2.2" />
    </>
  ),
  upload: () => (
    <>
      <path d="M12 15.4V4.2M7.4 8.8 12 4.2l4.6 4.6" />
      <path d="M4.5 16.5v2.2a1.8 1.8 0 0 0 1.8 1.8h11.4a1.8 1.8 0 0 0 1.8-1.8v-2.2" />
    </>
  ),
  info: () => (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 11v5.2" />
      <circle cx="12" cy="7.9" r=".5" />
    </>
  ),
  timer: () => (
    <>
      <circle cx="12" cy="13.4" r="7.4" />
      <path d="M12 9.4v4.2l2.6 1.6M9.8 3h4.4M12 3v3" />
    </>
  ),
  play: () => <path d="M8.2 5.4v13.2c0 .6.7 1 1.2.6l9.2-6.6a.75.75 0 0 0 0-1.2L9.4 4.8c-.5-.4-1.2 0-1.2.6z" />,
  pause: () => <path d="M9 5.5v13M15 5.5v13" />,
  skip: () => (
    <>
      <path d="M6 5.6v12.8c0 .6.7 1 1.2.6l8-6.4a.75.75 0 0 0 0-1.2l-8-6.4c-.5-.4-1.2 0-1.2.6z" />
      <path d="M19 5.5v13" />
    </>
  ),
  camera: () => (
    <>
      <path d="M3.5 8.6a1.8 1.8 0 0 1 1.8-1.8h2.2l1.4-2.2h6.2l1.4 2.2h2.2a1.8 1.8 0 0 1 1.8 1.8v8.8a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8z" />
      <circle cx="12" cy="12.8" r="3.4" />
    </>
  ),
  lock: () => (
    <>
      <rect x="5" y="10.4" width="14" height="10" rx="2.4" />
      <path d="M8 10.4V8a4 4 0 0 1 8 0v2.4" />
      <path d="M12 14.4v2.2" />
    </>
  ),
  calendar: () => (
    <>
      <rect x="4" y="5.4" width="16" height="15" rx="2.6" />
      <path d="M4 10h16M8.4 3.6v3.6M15.6 3.6v3.6" />
    </>
  ),
  envelope: () => (
    <>
      <rect x="3.5" y="5.6" width="17" height="12.8" rx="2.4" />
      <path d="m4.2 7.4 7.8 6 7.8-6" />
    </>
  ),
  scale: () => (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4.4" />
      <path d="M8.6 9.4a4.5 4.5 0 0 1 6.8 0M12 9.6l1.6-1.8" />
    </>
  ),

  // --- Rewards and marks ---
  leaf: () => (
    <>
      <path d="M5 19C4 11 8.6 5 19.4 4.6c.4 10.4-5 15.6-12.6 14.8" />
      <path d="M5 19c2.6-4.2 5.6-7.4 9-9.6" />
    </>
  ),
  seal: () => (
    <>
      <circle cx="12" cy="9.6" r="6.2" />
      <circle cx="12" cy="9.6" r="3.2" />
      <path d="m8.4 15-1.6 6.2 5.2-2.6 5.2 2.6-1.6-6.2" />
    </>
  ),
  heart: () => <path d="M12 19.8s-7.6-4.6-7.6-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.6 2.6c0 5.6-7.6 10.2-7.6 10.2z" />,
  feather: () => (
    <>
      <path d="M19.8 4.2c-7-.8-12 2.8-12.8 9.6l-.8 4.4 4.4-.8c6.8-.8 10.4-5.8 9.2-13.2z" />
      <path d="M6.2 18.2 14 10.4M10.6 14.8h4.6" />
    </>
  ),
  sun: () => (
    <>
      <circle cx="12" cy="12" r="3.8" />
      <path d="M12 3.4v2M12 18.6v2M3.4 12h2M18.6 12h2M5.9 5.9l1.4 1.4M16.7 16.7l1.4 1.4M18.1 5.9l-1.4 1.4M7.3 16.7l-1.4 1.4" />
    </>
  ),
  drop: () => <path d="M12 3.8C9 8 6.4 10.8 6.4 14.2a5.6 5.6 0 0 0 11.2 0c0-3.4-2.6-6.2-5.6-10.4z" />,

  // --- Habits ---
  moon: () => <path d="M19.6 14.6A8.2 8.2 0 1 1 9.4 4.4a6.4 6.4 0 0 0 10.2 10.2z" />,
  glass: () => (
    <>
      <path d="M6.4 4h11.2l-1.5 15.6a1.7 1.7 0 0 1-1.7 1.5H9.6a1.7 1.7 0 0 1-1.7-1.5z" />
      <path d="M7.2 11c1.6-1.1 3.2 1.1 4.8 0s3.2-1.1 4.8 0" />
    </>
  ),
  footprints: () => (
    <>
      <path d="M8 4.4c1.8 0 2.9 1.8 2.9 4 0 1.7-.7 2.6-.7 4.2H6.2c0-1.6-1.2-2.5-1.2-4.2 0-2.2 1.2-4 3-4z" />
      <path d="M6.4 15.2h3.6v1.2a1.8 1.8 0 0 1-3.6 0z" />
      <path d="M16 7c1.8 0 3 1.8 3 4 0 1.7-1.2 2.6-1.2 4.2h-4c0-1.6-.7-2.5-.7-4.2 0-2.2 1-4 2.9-4z" />
      <path d="M13.8 17.8h3.6V19a1.8 1.8 0 0 1-3.6 0z" />
    </>
  ),
  dumbbell: () => (
    <>
      <rect x="5.4" y="7" width="3.4" height="10" rx="1.4" />
      <rect x="15.2" y="7" width="3.4" height="10" rx="1.4" />
      <path d="M8.8 12h6.4M2.8 10v4M21.2 10v4" />
    </>
  ),
  bowl: () => (
    <>
      <path d="M3.4 11.6h17.2a8.6 8.6 0 0 1-8.6 8.4 8.6 8.6 0 0 1-8.6-8.4z" />
      <path d="M9 8.6c0-1.3 1.1-1.6 1.1-2.9M13.4 8.6c0-1.3 1.1-1.6 1.1-2.9" />
      <path d="M9.4 21.2h5.2" />
    </>
  ),
  guasha: () => (
    <>
      <path d="M3.4 13.2c0-4 4.2-7.6 8.6-7.6s8.6 3.6 8.6 7.6c0 2.1-1.5 3.2-3.1 3.2s-2.2-1.5-3.8-1.5h-3.4c-1.6 0-2.2 1.5-3.8 1.5-1.6 0-3.1-1.1-3.1-3.2z" />
      <path d="M7.6 11.4c1-1.5 2.4-2.3 4-2.5" />
    </>
  ),
  book: () => (
    <>
      <path d="M5.5 4.6A1.6 1.6 0 0 1 7.1 3h11.4v15.6H7.1a1.6 1.6 0 0 0-1.6 1.6z" />
      <path d="M5.5 20.2a1.6 1.6 0 0 0 1.6 1.6h11.4M9.6 7.4h5.6" />
    </>
  ),
  pen: () => (
    <>
      <path d="M12 3 16.6 10.6 12 15.6 7.4 10.6z" />
      <path d="M12 15.6V21M9.4 21h5.2" />
      <circle cx="12" cy="10" r="1.1" />
    </>
  ),
};

export type IconName = keyof typeof G;

/** Habit ids and content aliases that resolve to a glyph. */
const ALIAS: Record<string, IconName> = {
  sleep: 'moon',
  water: 'glass',
  steps: 'footprints',
  walk: 'footprints',
  strength: 'dumbbell',
  nourish: 'bowl',
  food: 'bowl',
  read: 'book',
  reading: 'book',
  journaling: 'pen',
  stone: 'guasha',
  chart: 'progress',
  streak: 'leaf',
  gentle: 'feather',
  recovery: 'feather',
  rest: 'moon',
  mail: 'envelope',
  letter: 'envelope',
  body: 'scale',
  weight: 'scale',
  reminder: 'bell',
  offline: 'cloud-off',
};

export const ICON_NAMES = Object.keys(G) as IconName[];

export function resolveIcon(name: string): IconName {
  if (name in G) return name as IconName;
  return ALIAS[name] ?? 'leaf';
}

export interface IconProps {
  name: IconName | (string & {});
  size?: number;
  /** Accessible name. Omit when the icon sits next to a visible label. */
  title?: string;
  class?: string;
  strokeWidth?: number;
}

export function Icon({ name, size = 24, title, class: cls, strokeWidth = 1.5 }: IconProps) {
  const Glyph = G[resolveIcon(name)];
  return (
    <svg
      class={cls ? `icon ${cls}` : 'icon'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width={strokeWidth}
      stroke-linecap="round"
      stroke-linejoin="round"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : 'true'}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      <Glyph />
    </svg>
  );
}

/** Named exports for direct use: `<TodayIcon size={22} />`. */
const make = (name: IconName) => (p: Omit<IconProps, 'name'>) => <Icon name={name} {...p} />;
export const TodayIcon = make('today');
export const JourneyIcon = make('journey');
export const MoveIcon = make('move');
export const ProgressIcon = make('progress');
export const JournalIcon = make('journal');
export const SettingsIcon = make('settings');
export const PlusIcon = make('plus');
export const CheckIcon = make('check');
export const CloseIcon = make('close');
export const ChevronLeftIcon = make('chevron-left');
export const ChevronRightIcon = make('chevron-right');
export const ChevronDownIcon = make('chevron-down');
export const LeafIcon = make('leaf');
