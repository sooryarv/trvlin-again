import type { TripData } from '@/trips';

import { createTripStore } from './tripStore';

type Store = ReturnType<typeof createTripStore>;

/** Remembers trips for as long as the app is open, and never touches the device. */
function memory() {
  let text: string | null = null;
  return {
    read: async () => text,
    write: async (next: string) => {
      text = next;
    },
  };
}

/**
 * Lets someone look around in example trips. Until they leave, the whole app works with a
 * second store that only lives in memory. Everything can be tried there, and nothing they do
 * can reach their own trips.
 */
export function withExample(saved: Store) {
  let example: Store | null = null;
  const listeners = new Set<() => void>();
  const tell = () => listeners.forEach((listener) => listener());
  const current = () => example ?? saved;
  saved.subscribe(tell);

  return {
    getState: () => current().getState(),
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    change: (...change: Parameters<Store['change']>) => current().change(...change),
    changeQuietly: (...change: Parameters<Store['changeQuietly']>) =>
      current().changeQuietly(...change),
    undo: () => current().undo(),
    forgetUndo: () => current().forgetUndo(),

    isExample: () => example !== null,
    /** Whether someone has trips of their own, also while they look at the example. */
    hasOwnTrips: () => saved.getState().data.trips.length > 0,
    async openExample(trips: TripData) {
      const next = createTripStore(memory());
      // Filled first, so the app never sees it empty. It shows distances the way you chose. Your
      // home and countries stay out of it, because these are somebody else's trips.
      const { distances } = saved.getState().data.profile;
      await next.change(() => ({ ...trips, profile: { ...trips.profile, distances } }));
      next.subscribe(tell);
      example = next;
      tell();
    },
    closeExample() {
      if (!example) return;
      example = null;
      tell();
    },
  };
}
