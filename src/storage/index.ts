import { useSyncExternalStore } from 'react';

import { deviceStorage } from './deviceStorage';
import { createTripStore } from './tripStore';

const store = createTripStore(deviceStorage);

/** The saved trips. The screen redraws whenever they change. */
export function useTrips() {
  return useSyncExternalStore(store.subscribe, store.getState, store.getState);
}

export const { change: changeTrips, changeQuietly, undo, forgetUndo } = store;
export { canBackUp, chooseBackup, saveBackup } from './backup';
export type { TripState } from './tripStore';
