import type { ComponentChildren } from 'preact';
import { createPortal } from 'preact/compat';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './icons';
import './ui.css';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  /** Visible heading. Omit and pass `label` for a sheet that supplies its own heading. */
  title?: string;
  label?: string;
  tone?: 'default' | 'paper';
  /** Full-screen takeover (the routine player). */
  full?: boolean;
  /** false blocks Esc, scrim and drag (a session in progress). */
  dismissible?: boolean;
  footer?: ComponentChildren;
  class?: string;
  children?: ComponentChildren;
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
const EXIT_MS = 220;
const stack: symbol[] = [];
let lockCount = 0;

function lock(on: boolean) {
  lockCount += on ? 1 : -1;
  document.body.style.overflow = lockCount > 0 ? 'hidden' : '';
  document.body.dataset.sheet = String(Math.max(0, lockCount));
}

/**
 * Bottom sheet on phones, centred panel on wide screens.
 * Drag the grab area down to close, Esc closes, Tab stays inside, focus returns to the trigger.
 */
export function Sheet({ open, onClose, title, label, tone = 'default', full, dismissible = true, footer, class: cls, children }: SheetProps) {
  const [present, setPresent] = useState(open);
  const [closing, setClosing] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const id = useRef(Symbol('sheet'));
  const onCloseRef = useRef(onClose);
  onCloseRef.current = () => { if (dismissibleRef.current) onClose(); };
  const dismissibleRef = useRef(dismissible);
  dismissibleRef.current = dismissible;
  const titleId = useRef(`sheet-t-${Math.random().toString(36).slice(2, 8)}`);

  // Mount / unmount with an exit animation.
  useEffect(() => {
    if (open) {
      setClosing(false);
      setPresent(true);
      return;
    }
    if (!present) return;
    setClosing(true);
    const t = setTimeout(() => {
      setPresent(false);
      setClosing(false);
    }, EXIT_MS);
    return () => clearTimeout(t);
  }, [open]);

  // Focus management, scroll lock, Esc and Tab trap while mounted.
  useLayoutEffect(() => {
    if (!present) return;
    const me = id.current;
    returnTo.current = document.activeElement as HTMLElement | null;
    stack.push(me);
    lock(true);
    const el = panel.current;
    const first = el?.querySelector<HTMLElement>('[data-autofocus]');
    (first ?? el)?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== me) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !el) return;
      const nodes = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => n.offsetParent !== null || n === document.activeElement);
      if (!nodes.length) {
        e.preventDefault();
        el.focus();
        return;
      }
      const a = nodes[0];
      const z = nodes[nodes.length - 1];
      const cur = document.activeElement;
      if (e.shiftKey && (cur === a || cur === el)) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && cur === z) { e.preventDefault(); a.focus(); }
      else if (!el.contains(cur)) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      const i = stack.indexOf(me);
      if (i >= 0) stack.splice(i, 1);
      lock(false);
      const back = returnTo.current;
      if (back && document.contains(back)) back.focus({ preventScroll: true });
    };
  }, [present]);

  // Drag the grab area down to dismiss.
  const drag = useRef<{ y0: number; t0: number; dy: number; id: number } | null>(null);
  const onDown = (e: PointerEvent) => {
    if (full || !dismissible || (e.target as HTMLElement).closest('button')) return;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    drag.current = { y0: e.clientY, t0: performance.now(), dy: 0, id: e.pointerId };
    panel.current?.classList.add('sheet--dragging');
  };
  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    d.dy = Math.max(0, e.clientY - d.y0);
    panel.current?.style.setProperty('--drag', `${d.dy}px`);
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    const p = panel.current;
    if (!d || !p) return;
    p.classList.remove('sheet--dragging');
    const v = d.dy / Math.max(1, performance.now() - d.t0);
    if (d.dy > 110 || (d.dy > 36 && v > 0.55)) onCloseRef.current();
    else p.style.setProperty('--drag', '0px');
  };

  if (!present) return null;
  const labelled = title ? { 'aria-labelledby': titleId.current } : { 'aria-label': label ?? 'Dialog' };
  // Portal to <body> so a page's own stacking context can never trap the sheet under the tab bar.
  return createPortal(
    <div class={`sheet-root${full ? ' sheet-root--full' : ''}${closing ? ' sheet-root--closing' : ''}`}>
      <div class="sheet-scrim" onClick={() => onCloseRef.current()} />
      <div
        ref={panel}
        class={`sheet${tone === 'paper' ? ' sheet--paper' : ''}${cls ? ` ${cls}` : ''}`}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        {...labelled}
      >
        <div class="sheet__grab" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <span class="sheet__handle" aria-hidden="true" />
          <div class="sheet__head">
            {title ? <h2 class={`sheet__title${full ? ' visually-hidden' : ''}`} id={titleId.current}>{title}</h2> : <span />}
            {dismissible ? (
              <button type="button" class="sheet__close" aria-label="Close" onClick={() => onCloseRef.current()}>
                <Icon name="close" size={22} />
              </button>
            ) : null}
          </div>
        </div>
        <div class="sheet__body scroll-contain">{children}</div>
        {footer && <div class="sheet__footer">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
