import type { Distances, TripData } from './types';

const KM_PER_MILE = 1.609344;

/** Chooses kilometres or miles for the whole app. */
export function setDistances(data: TripData, distances: Distances): TripData {
  return { ...data, profile: { ...data.profile, distances } };
}

/** Distances are always worked out in kilometres, and only turned into miles to show them. */
export function inUnit(km: number, distances: Distances): number {
  return distances === 'miles' ? km / KM_PER_MILE : km;
}
