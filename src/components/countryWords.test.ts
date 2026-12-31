import type { Country } from '@/trips';

import { countCountries, globeWords } from './countryWords';

const countries: Country[] = [
  { code: 'CA', list: 'visited', lastVisit: null },
  { code: 'JP', list: 'wishlist', lastVisit: null },
  { code: 'PT', list: 'visited', lastVisit: '2019-07' },
];
const home = { name: 'Oslo', latitude: 59.9, longitude: 10.7 };

test('each list has its own number', () => {
  expect(countCountries(countries)).toEqual({ visited: 2, wishlist: 1 });
  expect(countCountries([])).toEqual({ visited: 0, wishlist: 0 });
  const unknown: Country = { code: 'ZZ', list: 'visited', lastVisit: null };
  expect(countCountries([...countries, unknown]).visited).toBe(2);
});

test('VoiceOver hears what is on the globe, and nothing about what is not', () => {
  expect(globeWords({ trips: 1, home, countries })).toBe(
    'Globe with 1 trip; your home, Oslo; 2 countries you’ve been to; 1 country on your wishlist',
  );
  expect(globeWords({ trips: 5, home: null, countries: [] })).toBe('Globe with 5 trips');
  expect(globeWords({ home: null, countries: [] })).toBe('Globe');
});
