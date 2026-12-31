import { dayCount, groupOf } from './dates';
import type { Dates } from './dates';
import { inOrder, stopsOn } from './stops';
import type { Country, DateText, Stop, Trip, TripData } from './types';

export type NewTrip = Pick<Trip, 'id' | 'name' | 'startDate' | 'endDate'>;

/** Adds a trip. One that's already over never had a stub to tear off, so it gets no ticket moment. */
export function addTrip(data: TripData, trip: NewTrip, on: DateText): TripData {
  const ticketMomentPlayed = groupOf(trip, on) === 'past';
  return { ...data, trips: [...data.trips, { ...trip, ticketMomentPlayed }] };
}

/**
 * Changes a trip's name or dates. If the trip gets shorter or loses its dates,
 * places on the missing days move to Maybe. Notes for those days wait, out of sight,
 * until the trip has the days again. A trip that isn't over any more gets its stub back.
 */
export function editTrip(
  data: TripData,
  tripId: string,
  changes: Partial<Omit<NewTrip, 'id'>>,
  on: DateText,
): TripData {
  const trips = data.trips.map((trip) => {
    if (trip.id !== tripId) return trip;
    const next = { ...trip, ...changes };
    return groupOf(next, on) === 'past' ? next : { ...next, ticketMomentPlayed: false };
  });
  return tidy({ ...data, trips });
}

/** Deletes a trip, its places and its notes. To undo, go back to the data from before. */
export function deleteTrip(data: TripData, tripId: string): TripData {
  return {
    ...data,
    trips: data.trips.filter(({ id }) => id !== tripId),
    stops: data.stops.filter((stop) => stop.tripId !== tripId),
    days: data.days.filter((day) => day.tripId !== tripId),
  };
}

/**
 * Adds trips from a backup. A trip that's already here goes back to how it is in
 * the backup, and trips that aren't in the backup stay as they are. What you've chosen in
 * Settings wins, and the backup only fills in what you haven't. Your countries come together.
 */
export function mergeTrips(data: TripData, backup: TripData): TripData {
  const ids = new Set(backup.trips.map(({ id }) => id));
  return {
    ...data,
    profile: {
      distances: data.profile.distances ?? backup.profile.distances,
      home: data.profile.home ?? backup.profile.home,
      questionsAsked: data.profile.questionsAsked || backup.profile.questionsAsked,
    },
    countries: mergeCountries(data.countries, backup.countries),
    trips: [
      ...data.trips.map((trip) => backup.trips.find(({ id }) => id === trip.id) ?? trip),
      ...backup.trips.filter(({ id }) => !data.trips.some((trip) => trip.id === id)),
    ],
    stops: [...data.stops.filter(({ tripId }) => !ids.has(tripId)), ...backup.stops],
    days: [...data.days.filter(({ tripId }) => !ids.has(tripId)), ...backup.days],
  };
}

/**
 * Every country on either side. If only one of them says you've been there, you have. A wish
 * in the backup only counts for a country you haven't listed, because you may have been since.
 */
function mergeCountries(mine: Country[], backup: Country[]): Country[] {
  const same = (one: Country) => (other: Country) =>
    other.code === one.code && (other.list === one.list || one.list === 'wishlist');
  return [
    ...mine.map((country) => {
      const saved = country.list === 'visited' && backup.find(same(country));
      return saved ? { ...country, lastVisit: country.lastVisit ?? saved.lastVisit } : country;
    }),
    ...backup.filter((country) => !mine.some(same(country))),
  ];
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
