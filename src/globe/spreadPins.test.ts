import { spreadPins } from './spreadPins';

const SPACE = { gap: 12, reach: 14 };
const at = (x: number, y: number, inView = 1) => ({ x, y, inView });
const between = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

test('pins with room to spare stay exactly where they belong', () => {
  expect(spreadPins([at(10, 10), at(40, 10)], SPACE)).toEqual([
    { x: 10, y: 10 },
    { x: 40, y: 10 },
  ]);
});

test('close pins move apart and keep their direction', () => {
  // About how far apart Edinburgh, Porto and Lisbon are on the globe.
  const [edinburgh, porto, lisbon] = spreadPins([at(50, 40), at(47, 55), at(47, 57)], SPACE);
  expect(between(edinburgh, porto)).toBeGreaterThan(11.5);
  expect(between(porto, lisbon)).toBeGreaterThan(11.5);
  expect(porto.y).toBeLessThan(lisbon.y);
});

test('two trips to the same place both show', () => {
  const [first, second] = spreadPins([at(30, 30), at(30, 30)], SPACE);
  expect(between(first, second)).toBeCloseTo(12);
});

test('a crowd never drifts far from where it belongs', () => {
  const crowd = Array.from({ length: 20 }, (_, i) => at(50 + (i % 3), 50 + (i % 4)));
  spreadPins(crowd, SPACE).forEach((pin, i) => {
    expect(between(pin, crowd[i])).toBeLessThanOrEqual(SPACE.reach + 0.001);
  });
});

test('a pin at the edge of the globe pushes nobody until it comes round', () => {
  expect(spreadPins([at(10, 10), at(12, 10, 0)], SPACE)[0]).toEqual({ x: 10, y: 10 });
});
