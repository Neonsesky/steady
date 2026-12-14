import { signal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import './ui.css';

export interface ToastAction { label: string; run: () => void }
interface ToastState { id: number; message: string; action?: ToastAction }

const current = signal<ToastState | null>(null);
let seq = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

/** One toast at a time. Toasts with an action (Undo) stay for 6 s, plain ones for 3.5 s. */
export function showToast(message: string, opts: { action?: ToastAction; duration?: number } = {}) {
  clearTimeout(timer);
  const id = ++seq;
  current.value = { id, message, action: opts.action };
  timer = setTimeout(() => dismissToast(id), opts.duration ?? (opts.action ? 6000 : 3500));
}

export function dismissToast(id?: number) {
  if (id !== undefined && current.value?.id !== id) return;
  clearTimeout(timer);
  current.value = null;
}

export function ToastHost() {
  const t = current.value;
  useEffect(() => () => clearTimeout(timer), []);
  return (
    <div class="toast-host" role="status" aria-live="polite" aria-atomic="true">
      {t && (
        <div class="toast" key={t.id}>
          <span class="toast__msg">{t.message}</span>
          {t.action && (
            <button
              type="button"
              class="toast__action"
              onClick={() => {
                const run = t.action!.run;
                dismissToast(t.id);
                run();
              }}
            >
              {t.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
