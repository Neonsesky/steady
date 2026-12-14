import { signal } from '@preact/signals';

export const TABS = ['today', 'journey', 'move', 'progress', 'journal'] as const;
export type Tab = (typeof TABS)[number];
export type RouteName = Tab | 'settings' | 'onboarding';
const NAMES: RouteName[] = [...TABS, 'settings', 'onboarding'];

export const DEFAULT_ROUTE: RouteName = 'today';

function parse(hash: string): RouteName {
  const name = hash.replace(/^#\/?/, '').split(/[/?]/)[0] as RouteName;
  return NAMES.includes(name) ? name : DEFAULT_ROUTE;
}

export const route = signal<RouteName>(parse(typeof location === 'undefined' ? '' : location.hash));
/** The last tab visited, so Settings can open over it and close back to it. */
export const lastTab = signal<Tab>(TABS.includes(route.value as Tab) ? (route.value as Tab) : 'today');

export function href(name: RouteName): string {
  return `#/${name}`;
}

/** Replace the current entry instead of pushing a new one (guards, redirects). */
export function redirect(name: RouteName) {
  history.replaceState(null, '', href(name));
  sync();
}

function sync() {
  const next = parse(location.hash);
  if (TABS.includes(next as Tab)) lastTab.value = next as Tab;
  route.value = next;
}

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', sync);
  if (!location.hash) history.replaceState(null, '', href(DEFAULT_ROUTE));
}

export function closeSettings() {
  location.hash = href(lastTab.value);
}
