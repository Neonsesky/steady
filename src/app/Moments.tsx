import { lazy, Suspense } from 'preact/compat';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Progress } from 'src/core/types';
import { store } from './store';
import { route } from './router';
import { baseline, loadSeen, markShown, pendingMoments, saveSeen, type Moment, type Seen } from './momentLogic';

const MomentSheet = lazy(() => import('./MomentSheet'));
const MandalaMoment = lazy(() => import('src/screens/Moments/MandalaMoment'));

const COMEBACK_KEY = 'steady-comeback-shown';
const dayKey = () => new Date().toDateString();
/** The welcome-back sheet shows at most once per calendar day, even across reloads. */
function comebackDue(): boolean {
  try { return localStorage.getItem(COMEBACK_KEY) !== dayKey(); } catch { return true; }
}
function markComebackShown() {
  try { localStorage.setItem(COMEBACK_KEY, dayKey()); } catch { /* private mode */ }
}

/** `?demo=1&moment=seal|level|chapter|comeback` stages one moment for screenshots. Demo only. */
function staged(p: Progress): Moment | null {
  const q = new URLSearchParams(location.search);
  if (q.get('demo') !== '1') return null;
  const mandala = q.get('mandala');
  if (mandala) {
    // ?demo=1&mandala=1..5|finale opens the celebration directly; replay=1 shows it again after a reload.
    const key = `steady-staged-mandala-${mandala}`;
    try {
      if (sessionStorage.getItem(key) && q.get('replay') !== '1') return null;
      sessionStorage.setItem(key, '1');
    } catch { /* private mode */ }
    if (mandala === 'finale') return { kind: 'finale' };
    const n = Math.round(Number(mandala));
    return n >= 1 && n <= 5 ? { kind: 'chapter', n } : null;
  }
  const k = q.get('moment');
  // A staged moment shows once per browser session, so a reload never replays it.
  try {
    if (k && sessionStorage.getItem(`steady-staged-${k}`) && q.get('replay') !== '1') return null;
    if (k) sessionStorage.setItem(`steady-staged-${k}`, '1');
  } catch { /* private mode */ }
  if (k === 'seal') return { kind: 'seal', ids: [p.seals.find((s) => s.earned)?.id ?? 'first-steady'] };
  if (k === 'level') return { kind: 'level', level: Math.max(1, p.level) };
  if (k === 'chapter') return { kind: 'chapter', n: 1 };
  if (k === 'finale') return { kind: 'finale' };
  if (k === 'comeback') return { kind: 'comeback', number: 1 };
  return null;
}

/**
 * Watches progress and, one at a time, shows what is new: comeback, chapter done, level up, seal earned.
 * The first run on a device records a baseline instead, so old progress is never replayed.
 */
export function Moments() {
  const seen = useRef<Seen | null>(loadSeen());
  const [current, setCurrent] = useState<Moment | null>(null);
  const shown = useRef(false);
  const ready = store.ready.value;
  const p = store.progress.value;
  const onboarding = route.value === 'onboarding';

  useEffect(() => {
    if (!ready || onboarding || current) return;
    if (!shown.current) {
      const s = staged(p);
      if (s) { shown.current = true; const t = setTimeout(() => setCurrent(s), 600); return () => clearTimeout(t); }
    }
    if (!seen.current) { seen.current = baseline(p); saveSeen(seen.current); return; }
    // Demo data jumps between days on purpose, so only staged moments show there.
    if (store.isDemo) return;
    const next = pendingMoments(p, seen.current).find((m) => m.kind !== 'comeback' || comebackDue());
    if (!next) return;
    // Let the toast and the leaf press land first.
    const t = setTimeout(() => setCurrent(next), 1100);
    return () => clearTimeout(t);
  }, [ready, onboarding, current, p]);

  const close = () => {
    if (current?.kind === 'comeback') markComebackShown();
    if (current && seen.current) { seen.current = markShown(seen.current, current, p); saveSeen(seen.current); }
    setCurrent(null);
  };

  if (!current) return null;
  return (
    <Suspense fallback={null}>
      {current.kind === 'chapter' || current.kind === 'finale'
        ? <MandalaMoment store={store} mode={current} onClose={close} />
        : <MomentSheet moment={current} progress={p} onClose={close} />}
    </Suspense>
  );
}
