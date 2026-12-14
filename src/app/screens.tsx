import type { ComponentType } from 'preact';
import { lazy, Suspense } from 'preact/compat';
import { EmptyState } from 'src/ui/EmptyState';
import type { RouteName } from './router';

type Loader = () => Promise<{ default?: ComponentType }>;

/**
 * Screens live in src/screens/<Name>/index.tsx and export a default component.
 * They are discovered at build time so each wave can land independently.
 */
const modules = import.meta.glob<{ default?: ComponentType }>('../screens/*/index.tsx') as Record<string, Loader>;

const FOLDER: Record<RouteName, string> = {
  today: 'Today',
  journey: 'Journey',
  move: 'Move',
  progress: 'Progress',
  journal: 'Journal',
  settings: 'Settings',
  onboarding: 'Onboarding',
};

const cache = new Map<RouteName, ComponentType>();

function Missing({ name }: { name: string }) {
  return <EmptyState title={name} body="This page is not part of this build yet." />;
}

export function screenFor(name: RouteName): ComponentType {
  const hit = cache.get(name);
  if (hit) return hit;
  const load = modules[`../screens/${FOLDER[name]}/index.tsx`];
  const C: ComponentType = load
    ? (lazy(async () => {
        const m = await load();
        return { default: m.default ?? (() => <Missing name={FOLDER[name]} />) };
      }) as ComponentType)
    : () => <Missing name={FOLDER[name]} />;
  cache.set(name, C);
  return C;
}

export function Screen({ name }: { name: RouteName }) {
  const C = screenFor(name);
  return (
    <Suspense fallback={<div class="page-loading" aria-busy="true" />}>
      <C />
    </Suspense>
  );
}
