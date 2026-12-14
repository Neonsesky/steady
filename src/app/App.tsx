import { effect, signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { microcopy } from 'src/content/microcopy';
import { BRAND } from 'src/brand';
import { Icon } from 'src/ui/icons';
import { Sheet } from 'src/ui/Sheet';
import { ToastHost, showToast } from 'src/ui/Toast';
import { Moments } from './Moments';
import { store } from './store';
import { closeSettings, href, lastTab, redirect, route, TABS, type Tab } from './router';
import { Screen } from './screens';
import './app.css';

const t = microcopy;

function initial(name: string): string {
  const c = name.trim().charAt(0);
  return c ? c.toLocaleUpperCase() : BRAND.shortName.charAt(0);
}

/** Only an error or a rejected key shows a dot; syncing, idle and off stay silent. */
function Avatar() {
  const name = store.settings.value.name;
  const ss = store.syncState.value;
  const attention = ss === 'error' || ss === 'unauthorized';
  return (
    <a class="avatar pressable" href={href('settings')} aria-label={attention ? `${t.today.settingsLabel}. ${t.sync.attention}` : t.today.settingsLabel} style={{ position: 'relative' }}>
      <span aria-hidden="true">{initial(name)}</span>
      {attention ? <i class="avatar__dot" aria-hidden="true" /> : null}
    </a>
  );
}

const online = signal(typeof navigator === 'undefined' ? true : navigator.onLine);
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => { online.value = true; });
  window.addEventListener('offline', () => { online.value = false; });
}

/** Quiet, in-flow: she can keep logging, nothing is lost. */
function OfflineBanner() {
  if (online.value) return null;
  return (
    <p class="banner" role="status">
      <Icon name="cloud-off" size={18} />
      <span>{t.sync.offline}</span>
    </p>
  );
}

function Wordmark({ class: cls }: { class?: string }) {
  return (
    <a class={`pressable wordmark${cls ? ` ${cls}` : ''}`} href={href('today')} aria-label={BRAND.name}>
      <Icon name="leaf" size={22} />
      <span>{BRAND.name}</span>
    </a>
  );
}

function NavLinks({ active }: { active: Tab | null }) {
  return (
    <>
      {TABS.map((tab) => (
        <a
          key={tab}
          class={`pressable nav__item${active === tab ? ' nav__item--on' : ''}`}
          href={href(tab)}
          aria-current={active === tab ? 'page' : undefined}
        >
          <Icon name={tab} size={24} />
          <span>{t.tabs[tab]}</span>
        </a>
      ))}
    </>
  );
}

function Shell() {
  const r = route.value;
  const tab: Tab = (TABS as readonly string[]).includes(r) ? (r as Tab) : lastTab.value;
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  // After navigating, move focus to the page so keyboard and screen-reader users start at the top.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (r !== 'settings') main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [tab]);

  return (
    <div class="shell">
      <aside class="rail" aria-label="Main">
        <Wordmark />
        <nav class="rail__nav" aria-label="Main">
          <NavLinks active={r === 'settings' ? null : tab} />
        </nav>
        <a class={`rail__settings${r === 'settings' ? ' rail__settings--on' : ''}`} href={href('settings')}>
          <span class="avatar avatar--static" aria-hidden="true">{initial(store.settings.value.name)}</span>
          <span>{t.today.settingsLabel}</span>
        </a>
      </aside>

      <header class="topbar">
        <Wordmark />
        <Avatar />
      </header>

      <main class="main" id="main" ref={main} tabIndex={-1}>
        <OfflineBanner />
        <div class="page" key={tab}>
          <Screen name={tab} />
        </div>
      </main>

      <nav class="tabbar" aria-label="Main">
        <NavLinks active={r === 'settings' ? null : tab} />
      </nav>

      <Sheet open={r === 'settings'} onClose={closeSettings} title={t.settings.title} class="sheet--settings">
        {r === 'settings' && <Screen name="settings" />}
      </Sheet>
    </div>
  );
}

/** Applies the saved theme to <html> and remembers it for the no-flash script in index.html. */
function useTheme() {
  useEffect(
    () =>
      effect(() => {
        const pref = store.settings.value.theme;
        const dark = pref === 'dark' || (pref === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
        document.documentElement.dataset.theme = pref === 'auto' ? 'auto' : dark ? 'dark' : 'light';
        document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
        try {
          localStorage.setItem('steady-theme', pref);
        } catch { /* private mode */ }
      }),
    [],
  );
}

function useUpdatePrompt() {
  useEffect(() => {
    if (!import.meta.env.PROD) return;
    let cancelled = false;
    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        if (cancelled) return;
        const update = registerSW({
          onNeedRefresh() {
            showToast(t.errors.updateReady, { duration: 12000, action: { label: t.errors.updateCta, run: () => void update(true) } });
          },
        });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
}

export function App() {
  useTheme();
  useUpdatePrompt();
  const ready = store.ready.value;
  const onboarded = store.settings.value.onboarded;
  const r = route.value;

  // Guard: a book that has not been set up goes to onboarding, and a set-up book never sees it again.
  useEffect(() => {
    if (!ready) return;
    if (!onboarded && r !== 'onboarding') redirect('onboarding');
    else if (onboarded && r === 'onboarding') redirect('today');
  }, [ready, onboarded, r]);

  if (!ready) return <div class="boot" aria-busy="true" />;
  return (
    <>
      <a class="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        Skip to content
      </a>
      {r === 'onboarding' ? (
        <main class="onboarding-root" id="main" tabIndex={-1}><Screen name="onboarding" /></main>
      ) : (
        <Shell />
      )}
      <ToastHost />
      {r !== 'onboarding' && <Moments />}
    </>
  );
}
