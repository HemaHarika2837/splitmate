/**
 * Promise-based app dialogs rendered by <DialogHost /> (see components/DialogHost.tsx).
 * Uses a styled in-app modal on every platform instead of Alert / window.confirm.
 */
export interface DialogRequest {
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string; // undefined => single-button notice
  destructive?: boolean;
  resolve: (ok: boolean) => void;
}

type Listener = (req: DialogRequest) => void;
let listener: Listener | null = null;

export function setDialogListener(l: Listener | null) {
  listener = l;
}

export function confirm(title: string, message: string, confirmLabel = 'OK', destructive = false): Promise<boolean> {
  return new Promise((resolve) => {
    if (!listener) return resolve(false);
    listener({ title, message, confirmLabel, cancelLabel: 'Cancel', destructive, resolve });
  });
}

export function notify(title: string, message?: string): Promise<void> {
  return new Promise((resolve) => {
    if (!listener) return resolve();
    listener({ title, message, confirmLabel: 'OK', resolve: () => resolve() });
  });
}
