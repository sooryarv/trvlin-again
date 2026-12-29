import { hasLocation, straightLineKm } from './distance';
import type { Stop, TripData } from './types';

type Day = Stop['day'];

const byPosition = (a: Stop, b: Stop) => a.position - b.position;

/** The places on one day of a trip, in order. An empty day means Maybe. */
export function stopsOn(data: TripData, tripId: string, day: Day): Stop[] {
  return data.stops.filter((stop) => stop.tripId === tripId && stop.day === day).sort(byPosition);
}

/** Where a trip goes on the globe: its first place with a location, looking in Maybe last. */
export function firstPinned(data: TripData, tripId: string) {
  const last = Infinity;
  return data.stops
    .filter((stop) => stop.tripId === tripId)
    .filter(hasLocation)
    .sort((a, b) => (a.day ?? last) - (b.day ?? last) || byPosition(a, b))
    .at(0);
}

/**
 * Where a place already is in a trip. It's the same one if it's on the same spot,
 * or has the same name and is less than a kilometre away.
 */
export function findStop(
  data: TripData,
  tripId: string,
  place: { name: string; latitude: number; longitude: number },
): Stop | undefined {
  return data.stops
    .filter((stop) => stop.tripId === tripId)
    .filter(hasLocation)
    .find((stop) => {
      const km = straightLineKm(stop, place);
      return km < 0.001 || (km < 1 && stop.name === place.name);
    });
}

export type NewStop = Omit<Stop, 'position'>;

/** Adds a place at the end of its day. */
export function addStop(data: TripData, stop: NewStop): TripData {
  const position = stopsOn(data, stop.tripId, stop.day).length;
  return { ...data, stops: [...data.stops, { ...stop, position }] };
}

/** Moves a place to a spot in a day, or within its own day. Everything else shuffles along. */
export function moveStop(data: TripData, stopId: string, day: Day, position: number): TripData {
  const stop = data.stops.find(({ id }) => id === stopId);
  if (!stop) return data;

  const others = stopsOn(data, stop.tripId, day).filter(({ id }) => id !== stopId);
  const target = Math.max(0, Math.min(position, others.length));
  const newDay = [...others.slice(0, target), { ...stop, day }, ...others.slice(target)];
  const oldDay =
    stop.day === day
      ? []
      : stopsOn(data, stop.tripId, stop.day).filter(({ id }) => id !== stopId);
  return replaceStops(data, [...inOrder(newDay), ...inOrder(oldDay)]);
}

/** Gives a place another name. Its spot, day and location stay the same. */
export function renameStop(data: TripData, stopId: string, name: string): TripData {
  const stop = data.stops.find(({ id }) => id === stopId);
  return stop ? replaceStops(data, [{ ...stop, name }]) : data;
}

/** Gives a place a location, and so a pin. Its name, day and spot in the list stay the same. */
export function pinStop(
  data: TripData,
  stopId: string,
  { latitude, longitude }: { latitude: number; longitude: number },
): TripData {
  const stop = data.stops.find(({ id }) => id === stopId);
  return stop ? replaceStops(data, [{ ...stop, latitude, longitude }]) : data;
}

/** Removes a place and closes the gap. To undo, go back to the data from before. */
export function removeStop(data: TripData, stopId: string): TripData {
  const stop = data.stops.find(({ id }) => id === stopId);
  if (!stop) return data;

  const rest = stopsOn(data, stop.tripId, stop.day).filter(({ id }) => id !== stopId);
  const without = { ...data, stops: data.stops.filter(({ id }) => id !== stopId) };
  return replaceStops(without, inOrder(rest));
}

/** Numbers a list from 0, so there are never gaps or ties. */
export function inOrder(stops: Stop[]): Stop[] {
  return stops.map((stop, position) => ({ ...stop, position }));
}

function replaceStops(data: TripData, changed: Stop[]): TripData {
  const byId = new Map(changed.map((stop) => [stop.id, stop]));
  return { ...data, stops: data.stops.map((stop) => byId.get(stop.id) ?? stop) };
}
