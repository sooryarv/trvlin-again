import { NO_TRIPS, readTripData, TripDataError, writeTripData } from '@/trips';
import type { TripData } from '@/trips';

import type { TextStorage } from './types';

export type TripState = {
  /** `newer` and `broken` mean there are saved trips here that we can't open. */
  status: 'loading' | 'ready' | 'newer' | 'broken' | 'blocked';
  data: TripData;
  /** Whether the last change couldn't be saved, for example because the device is full. */
  saveFailed: boolean;
  /** What just happened, if it can be undone. */
  undoMessage: string | null;
};

type Change = (data: TripData) => TripData;

/**
 * Keeps the trips on screen and the saved trips the same. Each change starts
 * from what is saved right now, so two open tabs can't undo each other's work.
 */
export function createTripStore(storage: TextStorage) {
  let state: TripState = {
    status: 'loading',
    data: NO_TRIPS,
    saveFailed: false,
    undoMessage: null,
  };
  let lastText: string | null = null;
  let beforeChange: TripData | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>();

  function set(next: Partial<TripState>) {
    state = { ...state, ...next };
    listeners.forEach((listener) => listener());
  }

  /** One at a time, so a slow save can't overtake a later one. */
  function inTurn(job: () => Promise<void>): Promise<void> {
    const turn = queue.then(job);
    // If one change goes wrong, the ones after it still get their turn.
    queue = turn.catch(() => {});
    return turn;
  }

  async function readSaved() {
    let text: string | null;
    try {
      text = await storage.read();
    } catch {
      return set({ status: 'blocked', undoMessage: null });
    }
    if (state.status !== 'loading' && text === lastText) return;
    lastText = text;
    try {
      const data = text === null ? NO_TRIPS : readTripData(text);
      set({ status: 'ready', data, undoMessage: null });
    } catch (error) {
      const isNewer = error instanceof TripDataError && error.isNewer;
      set({ status: isNewer ? 'newer' : 'broken', data: NO_TRIPS, undoMessage: null });
    }
  }

  async function save(change: Change, undoMessage: string | null, isQuiet = false) {
    // A failed save leaves changes that are only on screen, so keep those.
    if (!state.saveFailed) await readSaved();
    // Never save over trips we couldn't open.
    if (state.status !== 'ready') return;
    const before = state.data;
    const data = change(before);
    if (data === before) return;
    const text = writeTripData(data);
    let saveFailed = false;
    try {
      await storage.write(text);
      lastText = text;
    } catch {
      saveFailed = true;
    }
    if (isQuiet) {
      // Undo still goes back to before the last real change, but keeps this one.
      beforeChange &&= change(beforeChange);
      return set({ data, saveFailed });
    }
    beforeChange = before;
    set({ data, saveFailed, undoMessage });
  }

  storage.onOutsideChange?.(() => {
    if (!state.saveFailed) void inTurn(readSaved);
  });
  void inTurn(readSaved);

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Makes a change and saves it. Give it a message to offer undo. */
    change: (change: Change, undoMessage: string | null = null) =>
      inTurn(() => save(change, undoMessage)),
    /** A change nobody made by hand, like "this animation has played". Undo isn't about it. */
    changeQuietly: (change: Change) => inTurn(() => save(change, null, true)),
    /** Goes back to just before the last change, if nothing has happened since. */
    undo: () => inTurn(() => save((data) => (state.undoMessage && beforeChange) || data, null)),
    forgetUndo: () => set({ undoMessage: null }),
  };
}
