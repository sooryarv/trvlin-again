import { arrangeNames } from './arrangeNames';
import type { Sides } from './arrangeNames';

const room: Sides = [0, 0, 390, 600];
const name = (x: number, y: number, width = 60) => ({ x, y, width, height: 22 });

test('a name sits in the middle of its country', () => {
  expect(arrangeNames([name(200, 300)], [], [], room)).toEqual([
    { item: name(200, 300), right: -30, down: -11 },
  ]);
});

test('it makes room for a pin, and for a name that matters more', () => {
  const [beside] = arrangeNames([name(200, 300)], [{ x: 200, y: 285 }], [], room);
  expect(beside.down).toBeGreaterThan(-11);
  const both = arrangeNames([name(200, 300), name(220, 306)], [], [], room);
  expect(both).toHaveLength(1);
});

test('a name never ends up under a button', () => {
  const button: Sides = [330, 0, 390, 110];
  expect(arrangeNames([name(310, 60)], [], [button], room)).toEqual([]);
});

test('a name that would stick out moves up, or is left out', () => {
  expect(arrangeNames([name(200, 595)], [], [], room)[0].down).toBeLessThan(-22);
  expect(arrangeNames([name(10, 300), name(200, 620), name(380, 300)], [], [], room)).toEqual([]);
});
