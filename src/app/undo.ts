import { microcopy } from 'src/content/microcopy';
import { showToast, type ToastAction } from 'src/ui/Toast';
import { store } from './store';

/** The Undo button on every write toast. Reverts the last write and says so. */
export function undoAction(): ToastAction {
  return {
    label: microcopy.toast.undo,
    run: () => { void store.undo().then(() => showToast(microcopy.toast.undone, { duration: 1800 })); },
  };
}

/** Toast with Undo attached: the shape every write uses. */
export function toastUndo(message: string) {
  showToast(message, { action: undoAction() });
}
