import { dayOnMap } from './dayNames';

const days = [1, 2, 3, null];
const withPins =
  (...pinned: (number | null)[]) =>
  (day: number | null) =>
    pinned.includes(day);

test('the map shows the day someone is reading', () => {
  expect(dayOnMap(days, 2, withPins(1, 2, null))).toBe(2);
  expect(dayOnMap(days, null, withPins(1, 2, null))).toBeNull();
});

test('a day without pins shows the last one before it, or else the first after', () => {
  expect(dayOnMap(days, 3, withPins(1, 2, null))).toBe(2);
  expect(dayOnMap(days, 1, withPins(3, null))).toBe(3);
  expect(dayOnMap(days, 1, withPins(null))).toBeNull();
});

test('there’s no map for a trip without pins', () => {
  expect(dayOnMap(days, 1, withPins())).toBeUndefined();
});
