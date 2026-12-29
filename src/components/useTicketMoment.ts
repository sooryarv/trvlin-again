import { useEffect, useState } from 'react';

import { changeQuietly } from '@/storage';
import { groupOf, tearTickets, ticketToTear } from '@/trips';
import type { DateText, Trip } from '@/trips';

/** How long after the tear begins the stamp hits the pass, in milliseconds. */
export const STAMP_LANDS = 800;
/** The pin on the globe follows a moment later, so you can look from one to the other. */
const PIN_TURNS = STAMP_LANDS + 250;

/** `whole` still has its stub. When it's `torn`, the stamp is landing, and then its pin turns. */
export type TicketMoment = { trip: Trip; stage: 'whole' | 'torn' | 'done'; tear: () => void };

/**
 * The trip that ended since you last opened the app, and how far its ticket moment is. Call
 * `tear` once its pass is on the screen. The trip keeps its spot for the rest of the day, or
 * until the app opens again, so nothing on the page jumps.
 */
export function useTicketMoment(trips: Trip[], today: DateText): TicketMoment | null {
  const [torn, setTorn] = useState<{ id: string; on: DateText; isDone: boolean } | null>(null);
  const isRunning = torn !== null && !torn.isDone;

  useEffect(() => {
    if (!isRunning) return;
    const timer = setTimeout(() => setTorn((last) => last && { ...last, isDone: true }), PIN_TURNS);
    return () => clearTimeout(timer);
  }, [isRunning]);

  const due = ticketToTear(trips, today);
  if (due && due.id !== torn?.id) {
    const tear = () => {
      setTorn({ id: due.id, on: today, isDone: false });
      void changeQuietly((data) => tearTickets(data, today));
    };
    return { trip: due, stage: 'whole', tear };
  }

  const trip = torn?.on === today && trips.find(({ id }) => id === torn.id);
  // It may have been deleted since, or its dates changed.
  if (!trip || groupOf(trip, today) !== 'past') return null;
  return { trip, stage: torn.isDone ? 'done' : 'torn', tear: () => {} };
}
