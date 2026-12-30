import { waits } from './landPins';

test('pins set off one after another, and a full day takes no longer than a short one', () => {
  expect(waits(0)).toEqual([]);
  expect(waits(1)).toEqual([0]);
  expect(waits(3)).toEqual([0, 160, 320]);
  expect(waits(9).at(-1)).toBeCloseTo(320);
});
