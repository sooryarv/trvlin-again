import type { Stop } from './types';

type Place = Pick<Stop, 'latitude' | 'longitude'>;
type Pinned = { latitude: number; longitude: number };

const EARTH_RADIUS_KM = 6371;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

export function hasLocation<T extends Place>(place: T): place is T & Pinned {
  return place.latitude !== null && place.longitude !== null;
}

/** The shortest way over the Earth's surface, in kilometres. Not a walking route. */
export function straightLineKm(from: Pinned, to: Pinned): number {
  const height = Math.sin(radians(to.latitude - from.latitude) / 2) ** 2;
  const width =
    Math.cos(radians(from.latitude)) *
    Math.cos(radians(to.latitude)) *
    Math.sin(radians(to.longitude - from.longitude) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(height + width)));
}

/**
 * How long a day's trail is, stop to stop in straight lines. It skips places
 * without a location. The route optimizer will have to beat this number.
 */
export function trailKm(stops: Place[]): number {
  const pinned = stops.filter(hasLocation);
  return pinned
    .slice(1)
    .reduce((total, stop, index) => total + straightLineKm(pinned[index], stop), 0);
}
