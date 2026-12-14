import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import './local.css';

export interface LocalSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Visually hide the title (when the content carries its own heading). */
  children: ComponentChildren;
}

/**
 * Stand-in for W2a's Sheet. Native <dialog>: focus trap, Esc, top layer and focus return come free.
 * Drag the grip down to close. W3: swap for src/ui/Sheet once it lands.
 */
export function LocalSheet({ open, onClose, title, children }: LocalSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ y: number; dy: number } | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const setOffset = (dy: number) => ref.current?.style.setProperty('--drag', `${Math.max(0, dy)}px`);

  return (
    <dialog
      ref={ref}
      class="lsheet"
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      onClose={() => { if (open) onClose(); }}
    >
      {open ? (
        <div class="lsheet__panel">
          <div
            class="lsheet__grip"
            onPointerDown={(e) => { drag.current = { y: e.clientY, dy: 0 }; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => { if (!drag.current) return; drag.current.dy = e.clientY - drag.current.y; setOffset(drag.current.dy); }}
            onPointerUp={() => {
              const dy = drag.current?.dy ?? 0;
              drag.current = null;
              setOffset(0);
              if (dy > 90) onClose();
            }}
            onPointerCancel={() => { drag.current = null; setOffset(0); }}
          >
            <span class="lsheet__handle" aria-hidden="true" />
          </div>
          <div class="lsheet__body scroll-contain">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}
