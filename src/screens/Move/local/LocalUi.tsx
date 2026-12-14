import { createPortal } from 'preact/compat';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ButtonHTMLAttributes, ComponentChildren } from 'preact';
import { signal } from '@preact/signals';
import { Icon } from 'src/ui/icons';
import './local-ui.css';

/**
 * Local copies of the shared primitives (W2a owns the real ones in src/ui/).
 * W3: swap these for Sheet, Toast, Button, Chip, Stepper, Segmented and delete this folder.
 */

/* ---------------- Button ---------------- */

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'size'> & {
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
  block?: boolean;
  icon?: string;
};

export function Button({ variant = 'secondary', block, icon, class: cls, children, ...rest }: ButtonProps) {
  return (
    <button type="button" class={`lbtn lbtn-${variant}${block ? ' lbtn-block' : ''}${cls ? ` ${cls}` : ''}`} {...rest}>
      {icon ? <Icon name={icon} size={20} /> : null}
      <span>{children}</span>
    </button>
  );
}

/* ---------------- Chips ---------------- */

export interface ChipOption<T extends string | number> { value: T; label: string }

export function ChipGroup<T extends string | number>({ options, value, onChange, label, multi, class: cls }: {
  options: ChipOption<T>[];
  value: T | T[] | null;
  onChange: (v: T) => void;
  label: string;
  multi?: boolean;
  class?: string;
}) {
  const isOn = (v: T) => (Array.isArray(value) ? value.includes(v) : value === v);
  return (
    <div class={`lchips${cls ? ` ${cls}` : ''}`} role={multi ? 'group' : 'radiogroup'} aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          class="lchip"
          role={multi ? undefined : 'radio'}
          aria-checked={multi ? undefined : isOn(o.value)}
          aria-pressed={multi ? isOn(o.value) : undefined}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Segmented ---------------- */

export function Segmented<T extends string>({ options, value, onChange, label }: {
  options: ChipOption<T>[]; value: T; onChange: (v: T) => void; label: string;
}) {
  return (
    <div class="lseg" role="radiogroup" aria-label={label} style={{ '--n': options.length, '--i': Math.max(0, options.findIndex((o) => o.value === value)) } as Record<string, string | number>}>
      <span class="lseg-thumb" aria-hidden="true" />
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} class="lseg-opt no-press" onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Stepper ---------------- */

export function Stepper({ value, onChange, min = 0, max = 999, step = 1, label, unit }: {
  value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; label: string; unit?: string;
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return (
    <div class="lstep" role="group" aria-label={label}>
      <button type="button" class="lstep-btn" aria-label={`Less ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(clamp(value - step))}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
      </button>
      <output class="lstep-val num" aria-live="polite">{value}{unit ? <span class="lstep-unit"> {unit}</span> : null}</output>
      <button type="button" class="lstep-btn" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(clamp(value + step))}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
      </button>
    </div>
  );
}

/* ---------------- Switch ---------------- */

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} class="lswitch no-press" onClick={() => onChange(!checked)}>
      <span class="lswitch-knob" />
    </button>
  );
}

/* ---------------- Field ---------------- */

export function Field({ label, hint, children, id }: { label: string; hint?: string; children: ComponentChildren; id?: string }) {
  return (
    <div class="lfield">
      <label class="lfield-label" for={id}>{label}</label>
      {children}
      {hint ? <p class="lfield-hint">{hint}</p> : null}
    </div>
  );
}

/* ---------------- Toast ---------------- */

interface ToastState { id: number; message: string; undo?: () => void }
const toastSig = signal<ToastState | null>(null);
let toastTimer: ReturnType<typeof setTimeout> | undefined;
let toastId = 0;

/** One toast at a time, auto-dismiss after 6 s (SPEC §6). */
export function showToast(message: string, undo?: () => void) {
  clearTimeout(toastTimer);
  toastSig.value = { id: ++toastId, message, undo };
  toastTimer = setTimeout(() => { toastSig.value = null; }, 6000);
}

export function ToastHost() {
  const t = toastSig.value;
  if (!t) return <div class="ltoast-live" role="status" aria-live="polite" />;
  return (
    <div class="ltoast-live" role="status" aria-live="polite">
      <div class="ltoast" key={t.id}>
        <span class="ltoast-msg">{t.message}</span>
        {t.undo ? (
          <button type="button" class="ltoast-undo" onClick={() => { const u = t.undo; toastSig.value = null; u?.(); }}>
            Undo
          </button>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- Sheet ---------------- */

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function Sheet({ open, onClose, title, children, full, dismissible = true, footer }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ComponentChildren;
  /** Full-screen takeover (the routine player). */
  full?: boolean;
  dismissible?: boolean;
  footer?: ComponentChildren;
}) {
  if (!open) return null;
  return createPortal(<SheetBody onClose={onClose} title={title} full={full} dismissible={dismissible} footer={footer}>{children}</SheetBody>, document.body);
}

function SheetBody({ onClose, title, children, full, dismissible, footer }: {
  onClose: () => void; title: string; children: ComponentChildren; full?: boolean; dismissible: boolean; footer?: ComponentChildren;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<Element | null>(typeof document !== 'undefined' ? document.activeElement : null);
  const titleId = useId();
  const [dy, setDy] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const drag = useRef<{ y: number; t: number } | null>(null);

  const close = () => {
    if (!dismissible) return;
    setLeaving(true);
    window.setTimeout(onClose, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200);
  };

  useLayoutEffect(() => {
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const first = panel.current?.querySelector<HTMLElement>('[data-autofocus]') ?? panel.current?.querySelector<HTMLElement>(FOCUSABLE) ?? panel.current;
    first?.focus({ preventScroll: true });
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      (trigger.current as HTMLElement | null)?.focus?.({ preventScroll: true });
    };
  }, []);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
    if (e.key !== 'Tab' || !panel.current) return;
    const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!items.length) { e.preventDefault(); return; }
    const a = items[0], z = items[items.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  };

  const down = (e: PointerEvent) => {
    if (!dismissible || full) return;
    drag.current = { y: e.clientY, t: e.timeStamp };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => { if (drag.current) setDy(Math.max(0, e.clientY - drag.current.y)); };
  const up = (e: PointerEvent) => {
    if (!drag.current) return;
    const v = dy / Math.max(1, e.timeStamp - drag.current.t);
    drag.current = null;
    if (dy > 120 || v > 0.6) { setDy(0); close(); } else setDy(0);
  };

  return (
    <div class={`lsheet-root${full ? ' is-full' : ''}${leaving ? ' is-leaving' : ''}`} onKeyDown={onKey}>
      <div class="lsheet-scrim" onClick={close} />
      <div
        ref={panel}
        class="lsheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        style={dy ? { transform: `translateY(${dy}px)`, transition: 'none' } : undefined}
      >
        {!full ? (
          <div class="lsheet-grab" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            <span class="lsheet-handle" />
          </div>
        ) : null}
        <div class="lsheet-head">
          <h2 id={titleId} class={full ? 'visually-hidden' : 'lsheet-title'}>{title}</h2>
          {dismissible ? (
            <button type="button" class="lsheet-close" aria-label="Close" onClick={close}><Icon name="close" size={22} /></button>
          ) : null}
        </div>
        <div class="lsheet-body scroll-contain">{children}</div>
        {footer ? <div class="lsheet-foot">{footer}</div> : null}
      </div>
    </div>
  );
}

/* ---------------- helpers ---------------- */

export function useDebouncedCallback<A extends unknown[]>(fn: (...a: A) => void, ms: number) {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  const call = (...a: A) => { clearTimeout(t.current); t.current = setTimeout(() => fnRef.current(...a), ms); };
  const flush = (...a: A) => { clearTimeout(t.current); fnRef.current(...a); };
  const cancel = () => clearTimeout(t.current);
  return { call, flush, cancel };
}

export const haptic = (p: number | number[] = 10) => { try { navigator.vibrate?.(p); } catch { /* unsupported */ } };

export function ScreenHead({ title, sub, back }: { title: string; sub?: string; back?: { href: string; label: string } }) {
  return (
    <header class="lhead">
      {back ? (
        <a class="lhead-back" href={back.href}><Icon name="chevron-left" size={20} /><span>{back.label}</span></a>
      ) : null}
      <h1>{title}</h1>
      {sub ? <p class="lhead-sub">{sub}</p> : null}
    </header>
  );
}
