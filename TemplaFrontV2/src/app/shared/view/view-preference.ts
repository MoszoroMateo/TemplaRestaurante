import { signal } from '@angular/core';

export type ViewMode = 'cards' | 'list';

/** Scoped to a screen instance, persisted under a key owned by that screen. */
export function createViewPreference(storageKey: string, defaultView: ViewMode = 'cards') {
  let initialView = defaultView;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === 'cards' || saved === 'list') initialView = saved;
  } catch {
    // Storage may be unavailable in restricted or server-rendered environments.
  }
  const view = signal<ViewMode>(initialView);

  return {
    view: view.asReadonly(),
    setView(next: ViewMode): void {
      view.set(next);
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        // Changing the presentation must still work without persistence.
      }
    },
  };
}
