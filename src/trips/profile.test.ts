import { inUnit, setCountry } from './profile';
import { NO_TRIPS } from './types';

test('miles are worked out from kilometres', () => {
  expect(inUnit(42.195, 'miles').toFixed(1)).toBe('26.2');
  expect(inUnit(42.195, 'km')).toBe(42.195);
});

test('a country is on one list at a time', () => {
  const wished = setCountry(setCountry(NO_TRIPS, 'NO', 'wishlist'), 'PT', 'wishlist');
  const been = setCountry(wished, 'NO', 'visited');
  expect(been.countries).toEqual([
    { code: 'PT', list: 'wishlist' },
    { code: 'NO', list: 'visited' },
  ]);
  expect(setCountry(been, 'NO', null).countries).toEqual([{ code: 'PT', list: 'wishlist' }]);
});
