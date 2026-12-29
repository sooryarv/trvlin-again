import { closest, landings, moveTo } from './landing';
import type { DayRows } from './landing';

const row = (top: number) => ({ top, bottom: top + 60 });
/** Three places, then a day with none, then one in Maybe. */
const days: DayRows[] = [
  { day: 1, top: 50, rows: [row(50), row(110), row(170)] },
  { day: 2, top: 300, rows: [] },
  { day: null, top: 400, rows: [row(400)] },
];
const spotsFor = (top: number) => landings(days, { top, height: 60 });
/** Where a place that began at `from` lands when its top is let go at `to`. */
const drop = (from: number, to: number) => {
  const spot = closest(spotsFor(from), to);
  return spot && [spot.day, spot.index, spot.top];
};

test('a place that hasn’t moved lands where it was', () => {
  expect([drop(50, 50), drop(110, 110), drop(170, 170)]).toEqual([
    [1, 0, 50],
    [1, 1, 110],
    [1, 2, 170],
  ]);
});

test('it swaps once it’s more than halfway over the next one, both ways', () => {
  expect([drop(50, 79), drop(50, 81)]).toEqual([
    [1, 0, 50],
    [1, 2, 110],
  ]);
  expect([drop(170, 141), drop(170, 139)]).toEqual([
    [1, 2, 170],
    [1, 1, 110],
  ]);
});

test('it can land on an empty day, or in Maybe', () => {
  // Lifting the place out of Day 1 moves everything below it up by its height.
  expect([drop(50, 250), drop(50, 900)]).toEqual([
    [2, 0, 240],
    [null, 1, 400],
  ]);
  expect(drop(400, 290)).toEqual([2, 0, 300]);
});

test('sizes that aren’t whole numbers don’t confuse it', () => {
  const uneven: DayRows[] = [
    {
      day: 1,
      top: 50,
      rows: [
        { top: 50, bottom: 110.0001 },
        { top: 110, bottom: 170 },
      ],
    },
  ];
  expect(closest(landings(uneven, { top: 110, height: 60 }), 110)?.top).toBeCloseTo(110);
});

test('without any days there’s nowhere to land', () => {
  expect(closest([], 10)).toBeNull();
});

test('the spots on both sides of a place mean it stays', () => {
  const place = { day: 1, position: 1 };
  expect(moveTo(place, { day: 1, index: 1 })).toBeNull();
  expect(moveTo(place, { day: 1, index: 2 })).toBeNull();
});

test('moving down counts without the place itself', () => {
  const first = { day: 1, position: 0 };
  expect(moveTo(first, { day: 1, index: 3 })).toEqual({ day: 1, position: 2 });
  expect(moveTo({ day: 1, position: 2 }, { day: 1, index: 0 })).toEqual({ day: 1, position: 0 });
  expect(moveTo(first, { day: null, index: 1 })).toEqual({ day: null, position: 1 });
});
