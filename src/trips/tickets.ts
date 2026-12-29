import { groupOf, groupTrips } from './dates';
import type { DateText, Trip, TripData } from './types';

/**
 * The trip that's over but still has the stub on its pass. If several trips ended since you
 * last opened the app, it's the latest: one ticket moment is a treat, and five are a queue.
 */
export function ticketToTear(trips: Trip[], on: DateText): Trip | null {
  const past = groupTrips(trips, on).find(({ group }) => group === 'past');
  return past?.trips.find(({ ticketMomentPlayed }) => !ticketMomentPlayed) ?? null;
}

/** Remembers that every trip that's over has lost its stub, so its moment never plays again. */
export function tearTickets(data: TripData, on: DateText): TripData {
  const isWhole = (trip: Trip) => !trip.ticketMomentPlayed && groupOf(trip, on) === 'past';
  if (!data.trips.some(isWhole)) return data;
  const trips = data.trips.map((trip) =>
    isWhole(trip) ? { ...trip, ticketMomentPlayed: true } : trip,
  );
  return { ...data, trips };
}
