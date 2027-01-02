import land from './land.json';
import {
  faceViewer,
  isInside,
  leanTo,
  placeAt,
  toVector,
  turnBetween,
  wrapAround,
} from './sphere';

test('the place in the middle faces straight at us', () => {
  const lisbon = toVector(38.7, -9.1);
  const [right, up, towards] = faceViewer(lisbon, { longitude: -9.1, tilt: 38.7 });
  expect([right, up, towards].map((v) => Math.round(v * 1e6) / 1e6 + 0)).toEqual([0, 0, 1]);
});

test('east is on the right, north is up, and the far side is behind', () => {
  const view = { longitude: 0, tilt: 0 };
  expect(faceViewer(toVector(0, 40), view)[0]).toBeGreaterThan(0);
  expect(faceViewer(toVector(40, 0), view)[1]).toBeGreaterThan(0);
  expect(faceViewer(toVector(0, 180), view)[2]).toBeCloseTo(-1);
});

test('a spot on the globe leads back to the place that shows there', () => {
  const view = { longitude: 170, tilt: 25 };
  for (const [latitude, longitude] of [
    [25, 170],
    [-17.8, 178],
    [21.3, -157.9],
    [64, 150],
  ]) {
    const [right, up, towards] = faceViewer(toVector(latitude, longitude), view);
    expect(towards).toBeGreaterThan(0);
    const place = placeAt(right, up, view)!;
    expect(place.latitude).toBeCloseTo(latitude);
    expect(place.longitude).toBeCloseTo(longitude);
  }
  expect(placeAt(0.8, 0.8, view)).toBeNull();
});

test('the globe leans towards a place, but never so far that it looks upside down', () => {
  expect(leanTo(40, -9)).toEqual({ longitude: -9, tilt: 24 });
  expect(leanTo(89, 0).tilt).toBe(32);
  expect(leanTo(-89, 0).tilt).toBe(-28);
});

test('the globe turns the short way, even across the date line', () => {
  expect(turnBetween(170, -170)).toBe(20);
  expect(turnBetween(-170, 170)).toBe(-20);
  expect(turnBetween(10, 370)).toBe(0);
  expect(turnBetween(-725, 0)).toBe(5);
});

const isLand = (latitude: number, longitude: number) =>
  land.some((coast) => isInside(coast, longitude, latitude));

test.each([
  ['Madrid', 40.4, -3.7],
  ['Kansas', 38.5, -98],
  ['central Australia', -25, 134],
  ['the Sahara', 23, 10],
])('%s is on land', (_place, latitude, longitude) => {
  expect(isLand(latitude, longitude)).toBe(true);
});

test.each([
  ['the middle of the Atlantic', 30, -40],
  ['the Pacific', 0, -150],
  ['the Indian Ocean', -20, 80],
])('%s is at sea', (_place, latitude, longitude) => {
  expect(isLand(latitude, longitude)).toBe(false);
});

test('every point of a coastline stays on the surface', () => {
  for (const point of land.flatMap(wrapAround)) expect(Math.hypot(...point)).toBeCloseTo(1, 9);
});
