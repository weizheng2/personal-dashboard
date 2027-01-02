import { DestroyRef, inject, Signal, signal } from '@angular/core';

/** Whether a media query matches now. Never in a test without a layout. */
export function injectMediaQuery(query: string): Signal<boolean> {
  const matches = signal(false);
  if (!('matchMedia' in window)) return matches;
  const list = window.matchMedia(query);
  matches.set(list.matches);
  const listener = new AbortController();
  list.addEventListener('change', () => matches.set(list.matches), { signal: listener.signal });
  inject(DestroyRef).onDestroy(() => listener.abort());
  return matches;
}

/** Where Today has the layout for a phone, as in its styles. */
export const NARROW = '(max-width: 59.99rem)';
