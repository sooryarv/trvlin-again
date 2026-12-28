import { hasLocation, straightLineKm, trailKm } from './distance';

const at = (latitude: number, longitude: number) => ({ latitude, longitude });
const nameOnly = { latitude: null, longitude: null };

test('distances match known ones', () => {
  // One degree along the equator, and central London to central Paris.
  expect(straightLineKm(at(0, 0), at(0, 1))).toBeCloseTo(111.19, 1);
  expect(straightLineKm(at(51.5074, -0.1278), at(48.8566, 2.3522))).toBeCloseTo(343.6, 0);
});

test('the shortest way can cross the date line', () => {
  expect(straightLineKm(at(0, 179.5), at(0, -179.5))).toBeCloseTo(111.19, 1);
});

test('opposite sides of the Earth still give a number', () => {
  expect(straightLineKm(at(0, 0), at(0, 180))).toBeCloseTo(Math.PI * 6371, 0);
});

test('a trail adds up its legs and skips places without a location', () => {
  const legs = straightLineKm(at(0, 0), at(0, 1)) + straightLineKm(at(0, 1), at(0, 3));
  expect(trailKm([at(0, 0), nameOnly, at(0, 1), at(0, 3)])).toBeCloseTo(legs, 6);
});

test('fewer than two places with a location have no trail', () => {
  expect(trailKm([])).toBe(0);
  expect(trailKm([at(1, 1), nameOnly])).toBe(0);
});

test('zero is a real place, not an empty one', () => {
  expect(hasLocation(at(0, 0))).toBe(true);
  expect(hasLocation(nameOnly)).toBe(false);
});
