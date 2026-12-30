import { useSyncExternalStore } from 'react';

import { deviceStorage } from './deviceStorage';
import { withExample } from './exampleTrips';
import { createTripStore } from './tripStore';

const store = withExample(createTripStore(deviceStorage));

/** The saved trips, or the example ones. The screen redraws whenever they change. */
export function useTrips() {
  return useSyncExternalStore(store.subscribe, store.getState, store.getState);
}

/** Whether someone is looking at the example, and whether they have trips of their own. */
export function useExample() {
  return {
    isExample: useSyncExternalStore(store.subscribe, store.isExample, store.isExample),
    hasOwnTrips: useSyncExternalStore(store.subscribe, store.hasOwnTrips, store.hasOwnTrips),
  };
}

export const {
  change: changeTrips,
  changeQuietly,
  undo,
  forgetUndo,
  openExample,
  closeExample,
} = store;
export { canBackUp, chooseBackup, saveBackup } from './backup';
export type { TripState } from './tripStore';
