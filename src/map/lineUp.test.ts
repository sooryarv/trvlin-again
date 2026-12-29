import { pointOn, viewOf } from './flatView';
import { lineUp } from './lineUp';

const lisbon = [
  { latitude: 38.6916, longitude: -9.216 },
  { latitude: 38.7033, longitude: -9.1788 },
];
const box = { left: 240, top: 480, width: 138, height: 158 };
const size = { width: 390, height: 844 };
const even = (padding: number) => ({
  top: padding,
  right: padding,
  bottom: padding,
  left: padding,
});
const smallView = viewOf(lisbon, box, even(14), 13);
const fullView = viewOf(lisbon, size, { ...even(56), bottom: 280 }, 15);

test('every place on the full map lands on the same place of the small one', () => {
  const { x, y, scale, isExact } = lineUp({ box, view: smallView }, { size, view: fullView });
  expect(isExact).toBe(true);
  expect(scale).toBeLessThan(1);
  for (const place of lisbon) {
    const [fullX, fullY] = pointOn(place, fullView, size);
    const [smallX, smallY] = pointOn(place, smallView, box);
    expect(x + fullX * scale).toBeCloseTo(box.left + smallX, 6);
    expect(y + fullY * scale).toBeCloseTo(box.top + smallY, 6);
  }
});

test.each([
  ['zoomed out to the whole world', { ...fullView, zoom: 1 }],
  ['zoomed in to one street', { ...fullView, zoom: 18 }],
  ['moved to another country', { ...fullView, latitude: 48.85, longitude: 2.35 }],
])('%s, it shrinks to fill the small map instead', (_, view) => {
  const { x, y, scale, isExact } = lineUp({ box, view: smallView }, { size, view });
  expect(isExact).toBe(false);
  expect(size.width * scale).toBeGreaterThanOrEqual(box.width);
  expect(size.height * scale).toBeGreaterThanOrEqual(box.height);
  expect(x + (size.width * scale) / 2).toBeCloseTo(box.left + box.width / 2);
  expect(y + (size.height * scale) / 2).toBeCloseTo(box.top + box.height / 2);
});

test('without a small view it still ends up in the corner', () => {
  expect(lineUp({ box, view: null }, { size, view: fullView }).isExact).toBe(false);
});
