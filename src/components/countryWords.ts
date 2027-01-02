import { COUNTRIES } from '@/countries';
import type { Country, Home } from '@/trips';

import { monthYear } from './dateRange';

/** How many countries you've been to, and how many you'd like to see. */
export function countCountries(countries: Country[]) {
  // A file from another program may hold a code that isn't in our list. It's kept, and not counted.
  const known = countries.filter((country) => COUNTRIES.some(({ code }) => code === country.code));
  const visited = known.filter(({ list }) => list === 'visited').length;
  return { visited, wishlist: known.length - visited };
}

/** "1 country", "2 countries". */
export const nations = (amount: number) => (amount === 1 ? '1 country' : `${amount} countries`);

/** What you've said about one country, for its card. */
export function countryWords(countries: Country[], code: string): string {
  const entryOn = (list: Country['list']) =>
    countries.find((country) => country.code === code && country.list === list);
  const visited = entryOn('visited');
  const isWished = entryOn('wishlist') !== undefined;
  if (!visited) return isWished ? 'On your wishlist' : 'You haven’t been here yet';
  return [
    'You’ve been here',
    visited.lastVisit && `, last in ${monthYear(visited.lastVisit)}`,
    isWished && ', and you’d go back',
  ]
    .filter(Boolean)
    .join('');
}

type OnGlobe = { trips?: number; home: Home | null; countries: Country[] };

/** What's on the globe, for VoiceOver. */
export function globeWords({ trips, home, countries }: OnGlobe): string {
  const { visited, wishlist } = countCountries(countries);
  const all = [
    trips !== undefined && (trips === 1 ? '1 trip' : `${trips} trips`),
    home && `your home, ${home.name}`,
    visited > 0 && `${nations(visited)} you’ve been to`,
    wishlist > 0 && `${nations(wishlist)} on your wishlist`,
  ].filter(Boolean);
  return all.length > 0 ? `Globe with ${all.join('; ')}` : 'Globe';
}
