import type { FoundPlace } from '@/search';
import { NO_TRIPS } from '@/trips';

import { countryOf, moveHome } from './homeCity';

const porto: FoundPlace = {
  id: '3',
  name: 'Porto',
  detail: 'City · Portugal',
  countryCode: 'PT',
  latitude: 41.15,
  longitude: -8.61,
};

test('moving home to a city ticks the country it’s in', () => {
  const { profile, countries } = moveHome(NO_TRIPS, porto);
  expect(profile.home).toEqual({ name: 'Porto', latitude: 41.15, longitude: -8.61 });
  expect(countries).toEqual([{ code: 'PT', list: 'visited', lastVisit: null }]);
});

test('a city in a country we don’t list still becomes home', () => {
  const elsewhere = { ...porto, countryCode: 'XX' };
  expect(countryOf(elsewhere)).toBeUndefined();
  const { profile, countries } = moveHome(NO_TRIPS, elsewhere);
  expect(profile.home?.name).toBe('Porto');
  expect(countries).toEqual([]);
});
