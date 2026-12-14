import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import './local.css';

interface ToastState { id: number; text: string; undo?: () => void }

/** Stand-in for W2a's Toast: 6 s, optional Undo. Render `node` once in the screen. */
export function useLocalToast(undoLabel = 'Undo') {
  const [t, setT] = useState<ToastState | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const show = useCallback((text: string, undo?: () => void) => {
    window.clearTimeout(timer.current);
    setT({ id: Date.now(), text, undo });
    timer.current = window.setTimeout(() => setT(null), 6000);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const node = t ? (
    <div class="ltoast" role="status" key={t.id}>
      <span class="ltoast__text">{t.text}</span>
      {t.undo ? (
        <button type="button" class="ltoast__undo" onClick={() => { t.undo?.(); setT(null); }}>{undoLabel}</button>
      ) : null}
    </div>
  ) : null;
  return { show, node };
}
