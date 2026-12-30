import { distancesFor } from './distances';

test.each([
  ['en-US', 'miles'],
  ['en-GB', 'miles'],
  ['es-419-US', 'miles'],
  ['en-CA', 'km'],
  ['pt-PT', 'km'],
  ['en', 'km'],
  // Not a country, although it holds the same letters.
  ['gb-XX', 'km'],
])('a phone set to %s starts with %s', (locale, distances) => {
  expect(distancesFor(locale)).toBe(distances);
});
