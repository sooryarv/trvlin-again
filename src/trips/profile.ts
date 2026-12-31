import type { Country, CountryList, Distances, Home, TripData } from './types';

const KM_PER_MILE = 1.609344;

/** Chooses kilometres or miles for the whole app. */
export function setDistances(data: TripData, distances: Distances): TripData {
  return { ...data, profile: { ...data.profile, distances } };
}

/** Says where home is, or takes it away. */
export function setHome(data: TripData, home: Home | null): TripData {
  return { ...data, profile: { ...data.profile, home } };
}

/** The two questions come after your first trip, and never again. */
export function finishQuestions(data: TripData): TripData {
  return { ...data, profile: { ...data.profile, questionsAsked: true } };
}

const isOn = (country: Country, code: string, list: CountryList) =>
  country.code === code && country.list === list;

/** Puts a country on one of your lists. It can be on both: you've been, and you'd go back. */
export function addCountry(data: TripData, code: string, list: CountryList): TripData {
  if (data.countries.some((country) => isOn(country, code, list))) return data;
  return { ...data, countries: [...data.countries, { code, list, lastVisit: null }] };
}

/** Takes a country off one of your lists. The other one stays as it is. */
export function removeCountry(data: TripData, code: string, list: CountryList): TripData {
  return { ...data, countries: data.countries.filter((country) => !isOn(country, code, list)) };
}

/** Says when you were last in a country: a month, only a year, or null to leave it open. */
export function setLastVisit(data: TripData, code: string, lastVisit: string | null): TripData {
  const countries = data.countries.map((country) =>
    isOn(country, code, 'visited') ? { ...country, lastVisit } : country,
  );
  return { ...data, countries };
}

/** Distances are always worked out in kilometres, and only turned into miles to show them. */
export function inUnit(km: number, distances: Distances): number {
  return distances === 'miles' ? km / KM_PER_MILE : km;
}
