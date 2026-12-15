import { lazy, Suspense } from 'preact/compat';
import { useState } from 'preact/hooks';
import { microcopy } from 'src/content/microcopy';
import type { Store } from 'src/data/store';
import { useMandalaLeaves } from 'src/screens/Moments/useMandalaLeaves';

const Mandala = lazy(() => import('src/ui/art/Mandala'));
const MandalaMoment = lazy(() => import('src/screens/Moments/MandalaMoment'));
const t = microcopy.mandala;
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));

/** The growing mandala at the top of Journey: finished rings, this chapter's ring filling as days press. */
export function MandalaCard({ store }: { store: Store }) {
  const { leaves, pressed } = useMandalaLeaves(store);
  const p = store.progress.value;
  const [open, setOpen] = useState(false);
  const done = p.finished || pressed >= 75;
  return (
    <section class="mandala-card" aria-labelledby="mdl-h">
      <button
        type="button"
        class="mandala-card__btn pressable"
        onClick={() => setOpen(true)}
      >
        <span class="mandala-card__art" aria-hidden="true">
          <Suspense fallback={null}>
            <Mandala leaves={leaves} rings={p.chapter} complete={done ? 5 : Math.max(0, p.chapter - 1)} bloom={done ? 'open' : 'bud'} engraved={done} grow />
          </Suspense>
        </span>
        <span class="mandala-card__text">
          <h2 id="mdl-h" class="mandala-card__title">{t.cardTitle}</h2>
          <span class="mandala-card__meta">{done ? t.cardMetaDone : fill(t.cardMeta, { n: pressed })}</span>
          <span class="mandala-card__open">{t.cardOpen}</span>
        </span>
      </button>
      {open && (
        <Suspense fallback={null}>
          <MandalaMoment store={store} mode={{ kind: 'view' }} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </section>
  );
}
