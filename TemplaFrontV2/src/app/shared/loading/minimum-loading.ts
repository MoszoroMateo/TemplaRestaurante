import { DestroyRef, effect, inject, Signal, signal } from '@angular/core';

export const CATALOGUE_LOADING_MS = 850;

/** Keep one shared loading window for a screen's KPIs and results. */
export function minimumLoading(
  source: Signal<boolean>,
  duration: number | Signal<number> = CATALOGUE_LOADING_MS,
): Signal<boolean> {
  const visible = signal(source());
  let startedAt = source() ? Date.now() : 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  effect(() => {
    const loading = source();
    if (timer) clearTimeout(timer);
    timer = undefined;
    if (loading) {
      if (!visible()) startedAt = Date.now();
      visible.set(true);
    } else {
      const milliseconds = typeof duration === 'number' ? duration : duration();
      const remaining = Math.max(0, milliseconds - (Date.now() - startedAt));
      if (visible() && remaining > 0) timer = setTimeout(() => visible.set(false), remaining);
      else visible.set(false);
    }
  });
  inject(DestroyRef).onDestroy(() => {
    if (timer) clearTimeout(timer);
  });
  return visible.asReadonly();
}
