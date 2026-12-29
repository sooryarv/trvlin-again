import { useSyncExternalStore } from 'react';

let height = 0;
const listeners = new Set<() => void>();

/** Called by the message at the bottom of the screen, with 0 when there isn't one. */
export function setToastHeight(next: number) {
  height = next;
  listeners.forEach((listener) => listener());
}

/** How much room the message at the bottom needs, for things that move out of its way. */
export function useToastHeight(): number {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => height,
    () => 0,
  );
}
