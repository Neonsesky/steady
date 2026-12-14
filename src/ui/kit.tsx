import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { Icon } from './icons';
import './ui.css';

/** Toggle switch. `label` names it for assistive tech. */
export function Switch({ checked, onChange, label, labelledBy }: { checked: boolean; onChange: (v: boolean) => void; label?: string; labelledBy?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
      class={`switch no-press${checked ? ' switch--on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span class="switch__knob" />
    </button>
  );
}

/** Label, control, optional hint. */
export function Field({ label, hint, children, id }: { label: string; hint?: string; children: ComponentChildren; id?: string }) {
  return (
    <div class="field">
      <label class="field__label" for={id}>{label}</label>
      {children}
      {hint ? <p class="field__hint">{hint}</p> : null}
    </div>
  );
}

/** Page heading used by every tab. */
export function ScreenHead({ title, sub, back }: { title: string; sub?: string; back?: { href: string; label: string } }) {
  return (
    <header class="screen__head">
      {back ? (
        <a class="screen__back" href={back.href}><Icon name="chevron-left" size={20} /><span>{back.label}</span></a>
      ) : null}
      <h1>{title}</h1>
      {sub ? <p class="screen__sub">{sub}</p> : null}
    </header>
  );
}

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
