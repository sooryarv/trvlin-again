import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

type Part = RefObject<ComponentRef<typeof View> | null>;

/** What a trip leaves the front page with. */
export type StartParts = {
  /** What the big globe hangs in, and nothing else. */
  sky: Part;
  ticket: Part;
};

export type ArrivalParts = {
  /** The list's compass, and then its globe. */
  globe: Part;
  /** The pass of the trip that was just made. */
  pass: Part;
};

/** Called by the front page right before a new trip goes to the list. */
export function sendToList(_tripId: string, _from: StartParts) {}

/**
 * Takes a new trip from the front page into the list. It answers which trip that was, and
 * whether it's still on its way. The phone app will animate this its own way, so for now the
 * trip is simply there.
 */
export function useArrival(_parts: ArrivalParts): { tripId: string | null; isMoving: boolean } {
  return { tripId: null, isMoving: false };
}
