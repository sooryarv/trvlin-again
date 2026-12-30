import type { CountryList, Distances, Home, TripData } from './types';

const KM_PER_MILE = 1.609344;

/** Chooses kilometres or miles for the whole app. */
export function setDistances(data: TripData, distances: Distances): TripData {
  return { ...data, profile: { ...data.profile, distances } };
}

/** Says where home is, or takes it away. */
export function setHome(data: TripData, home: Home | null): TripData {
  return { ...data, profile: { ...data.profile, home } };
}

/**
 * Puts a country on one of your lists, or takes it off both. It's only ever on one: once
 * you've been somewhere, it's no longer a wish.
 */
export function setCountry(data: TripData, code: string, list: CountryList | null): TripData {
  const others = data.countries.filter((country) => country.code !== code);
  return { ...data, countries: list ? [...others, { code, list }] : others };
}

/** Distances are always worked out in kilometres, and only turned into miles to show them. */
export function inUnit(km: number, distances: Distances): number {
  return distances === 'miles' ? km / KM_PER_MILE : km;
}
