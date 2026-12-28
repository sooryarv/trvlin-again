import { isTrailEnd, trailBetween } from './trail';

const tower = { latitude: 38.6916, longitude: -9.216 };
const castle = { latitude: 38.7139, longitude: -9.1335 };

test('the trail visits stops in order, with longitude first', () => {
  expect(trailBetween([tower, castle]).geometry.coordinates).toEqual([
    [-9.216, 38.6916],
    [-9.1335, 38.7139],
  ]);
});

test('there is no trail until there are two stops', () => {
  expect(trailBetween([]).geometry.coordinates).toEqual([]);
  expect(trailBetween([tower]).geometry.coordinates).toEqual([]);
});

test('only the last of several stops ends the trail', () => {
  expect([0, 1, 2].map((index) => isTrailEnd(index, 3))).toEqual([false, false, true]);
  expect(isTrailEnd(0, 1)).toBe(false);
});
