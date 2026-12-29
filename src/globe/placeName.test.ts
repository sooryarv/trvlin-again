import { placeName } from './placeName';

const GLOBE = 260;

test('a name goes above its pin when nothing is in the way', () => {
  expect(placeName({ x: 130, y: 130 }, [], 80, GLOBE)).toEqual({ x: 90, y: 76 });
});

test('it goes below when there’s a pin above, and beside when there are both', () => {
  const [north, middle, south] = [80, 104, 128].map((y) => ({ x: 130, y }));
  expect(placeName(south, [north, middle], 60, GLOBE).y).toBeGreaterThan(south.y);
  expect(placeName(north, [middle, south], 60, GLOBE).y).toBeLessThan(north.y);
  expect(placeName(middle, [north, south], 60, GLOBE).x).toBeGreaterThan(middle.x);
});

test('it stays on the globe', () => {
  for (const x of [5, 130, 255]) {
    for (const y of [5, 130, 255]) {
      const spot = placeName({ x, y }, [], 120, GLOBE);
      expect(spot.x).toBeGreaterThanOrEqual(0);
      expect(spot.x + 120).toBeLessThanOrEqual(GLOBE);
      expect(spot.y).toBeGreaterThanOrEqual(0);
      expect(spot.y + 44).toBeLessThanOrEqual(GLOBE);
    }
  }
});
