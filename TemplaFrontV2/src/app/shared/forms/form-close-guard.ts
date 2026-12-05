import { signal } from '@angular/core';

/** Compare actual values so undoing an edit does not leave a false dirty state. */
export function createFormCloseGuard(options: {
  value: () => unknown;
  saving: () => boolean;
  dismiss: () => void;
  hasExtraChanges?: () => boolean;
}) {
  const confirmationOpen = signal(false);
  let initialValue = '';

  return {
    confirmationOpen: confirmationOpen.asReadonly(),
    captureInitialValue: () => (initialValue = JSON.stringify(options.value())),
    requestClose: () => {
      if (options.saving() || confirmationOpen()) return;
      if (JSON.stringify(options.value()) !== initialValue || options.hasExtraChanges?.()) {
        confirmationOpen.set(true);
      } else {
        options.dismiss();
      }
    },
    keepEditing: () => confirmationOpen.set(false),
    discard: () => {
      if (options.saving() || !confirmationOpen()) return;
      confirmationOpen.set(false);
      options.dismiss();
    },
  };
}
