import { dayCount } from './dates';
import type { Dates } from './dates';
import { inOrder, stopsOn } from './stops';
import type { Stop, Trip, TripData } from './types';

export type NewTrip = Pick<Trip, 'id' | 'name' | 'startDate' | 'endDate'>;

export function addTrip(data: TripData, trip: NewTrip): TripData {
  return { ...data, trips: [...data.trips, { ...trip, ticketMomentPlayed: false }] };
}

/**
 * Changes a trip's name or dates. If the trip gets shorter or loses its dates,
 * places on the missing days move to Maybe.
 */
export function editTrip(
  data: TripData,
  tripId: string,
  changes: Partial<Omit<Trip, 'id'>>,
): TripData {
  const trips = data.trips.map((trip) => (trip.id === tripId ? { ...trip, ...changes } : trip));
  return tidy({ ...data, trips });
}

/** Deletes a trip and its places. To undo, go back to the data from before. */
export function deleteTrip(data: TripData, tripId: string): TripData {
  return {
    ...data,
    trips: data.trips.filter(({ id }) => id !== tripId),
    stops: data.stops.filter((stop) => stop.tripId !== tripId),
  };
}

/** Places on days the trip no longer has, in the order they were planned. */
export function leftOverStops(data: TripData, tripId: string, dates: Dates): Stop[] {
  const length = dayCount(dates);
  return data.stops
    .filter((stop) => stop.tripId === tripId && stop.day !== null && stop.day > length)
    .sort((a, b) => a.day! - b.day! || a.position - b.position);
}

/** Puts every place on a day that exists, and numbers each day from 0. */
export function tidy(data: TripData): TripData {
  const stops = data.trips.flatMap((trip) => {
    const days = Array.from({ length: dayCount(trip) }, (_, index) =>
      stopsOn(data, trip.id, index + 1),
    );
    const leftOver = leftOverStops(data, trip.id, trip).map((stop) => ({ ...stop, day: null }));
    const maybe = [...stopsOn(data, trip.id, null), ...leftOver];
    return [...days, maybe].flatMap(inOrder);
  });
  return { ...data, stops };
}
