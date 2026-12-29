import { pointOn, viewOf } from './flatView';

const size = { width: 138, height: 158 };
const padding = { top: 14, right: 14, bottom: 40, left: 14 };
const castle = { latitude: 38.7139, longitude: -9.1335 };
const tower = { latitude: 38.6916, longitude: -9.216 };
const museum = { latitude: 38.737, longitude: -9.1545 };

test('every place fits inside the padding, and at least two of them touch it', () => {
  const places = [castle, tower, museum];
  const view = viewOf(places, size, padding, 20);
  const points = places.map((place) => pointOn(place, view, size));
  const [across, down] = [points.map(([x]) => x), points.map(([, y]) => y)];
  expect(Math.min(...across)).toBeCloseTo(14);
  expect(Math.max(...across)).toBeCloseTo(138 - 14);
  expect(Math.min(...down)).toBeGreaterThanOrEqual(14);
  expect(Math.max(...down)).toBeLessThanOrEqual(158 - 40);
});

test('a single place keeps its surroundings, in the middle of the space that’s left', () => {
  const view = viewOf([castle], size, padding, 14);
  expect(view.zoom).toBe(14);
  const [x, y] = pointOn(castle, view, size);
  expect(x).toBeCloseTo(69);
  expect(y).toBeCloseTo(66);
});

test('places on both sides of the world still give a map', () => {
  const view = viewOf(
    [
      { latitude: 60, longitude: -170 },
      { latitude: -40, longitude: 175 },
    ],
    size,
    padding,
    14,
  );
  expect(view.zoom).toBe(0);
});

test('zooming in by one level puts places twice as far apart', () => {
  const near = { ...castle, zoom: 12 };
  const [x] = pointOn(tower, near, size);
  const [closerX] = pointOn(tower, { ...near, zoom: 13 }, size);
  expect(closerX - 69).toBeCloseTo(2 * (x - 69));
});
