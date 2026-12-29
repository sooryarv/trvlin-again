import { paintCover } from './pixelCover';
import type { Cover } from './pixelCover';

const LAND = [230, 200, 140, 255];
const grid = { width: 40, height: 60 };
const smallGrid = { width: 20, height: 20 };
/** Every pixel of the small map has a colour of its own, so a mix-up shows. */
const picture = new Uint8ClampedArray(
  Array.from({ length: 400 }, (_, i) => [i % 256, i >> 8, 7, 255]).flat(),
);
const cover: Cover = {
  grid,
  land: new Uint8ClampedArray(Array.from({ length: 2400 }, () => LAND).flat()),
  small: { grid: smallGrid, picture, left: 10, top: 30 },
  block: 5,
};
const pixel = (painted: Uint8ClampedArray, x: number, y: number) => [
  ...painted.slice((y * grid.width + x) * 4, (y * grid.width + x) * 4 + 4),
];
const holes = (painted: Uint8ClampedArray) =>
  painted.filter((value, i) => i % 4 === 3 && value === 0).length;

test('closed, it has the small map exactly in its place, so it lands without a jump', () => {
  const painted = paintCover(cover, { opened: 0, crumbled: 0 });
  for (let y = 0; y < 20; y++) {
    for (let x = 0; x < 20; x++) {
      const at = (y * 20 + x) * 4;
      expect(pixel(painted, x + 10, y + 30)).toEqual([...picture.slice(at, at + 4)]);
    }
  }
  expect(pixel(painted, 9, 30)).toEqual(LAND);
  expect(pixel(painted, 30, 49)).toEqual(LAND);
});

test('open, nothing is left of it', () => {
  expect(holes(paintCover(cover, { opened: 1, crumbled: 1 }))).toBe(2400);
});

test('it opens from the middle of the places, and never covers up again on the way', () => {
  const steps = [0, 0.2, 0.4, 0.6, 0.8, 1].map((opened) =>
    paintCover(cover, { opened, crumbled: 1 }),
  );
  const open = steps.map(holes);
  expect(open[0]).toBe(0);
  expect(open).toEqual([...open].sort((a, b) => a - b));
  // Halfway there's a hole in the middle, and the far corner is still covered.
  expect(pixel(steps[3], 20, 40)[3]).toBe(0);
  expect(pixel(steps[3], 0, 0)[3]).toBe(255);
});

test('the edge crumbles, but the middle of the picture stays whole', () => {
  const painted = paintCover(cover, { opened: 0, crumbled: 1 });
  const edge = Array.from({ length: 20 }, (_, x) => pixel(painted, x + 10, 30));
  const gone = edge.filter((color) => color.join() === LAND.join()).length;
  expect(gone).toBeGreaterThan(5);
  expect(gone).toBeLessThan(20);
  expect(pixel(painted, 20, 40)).toEqual([...picture.slice(210 * 4, 210 * 4 + 4)]);
});
