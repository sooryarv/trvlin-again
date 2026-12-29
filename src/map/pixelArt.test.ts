import { lightColors } from '@/theme';

import { dissolve, Ground, paintMap, readGround } from './pixelArt';

const { pixelMap: paint } = lightColors;
const letters = { '.': Ground.land, p: Ground.park, '~': Ground.sea, '#': Ground.road };

/** A map written as text, with one letter for each pixel. */
const draw = (rows: string[]) =>
  rows.flatMap((row) => [...row].map((mark) => letters[mark as '.']));
const gridOf = (rows: string[]) => ({ width: rows[0].length, height: rows.length });

/** The same map as the hidden one would draw it, with 2 by 2 dots for each pixel. */
function drawn(rows: string[]) {
  const colors = { '.': [255, 0, 0], p: [0, 255, 0], '~': [0, 0, 255], '#': [255, 255, 255] };
  return new Uint8ClampedArray(
    rows.flatMap((row) => {
      const line = [...row].flatMap((mark) => [0, 1].flatMap(() => [...colors[mark as '.'], 255]));
      return [...line, ...line];
    }),
  );
}

function colorAt(picture: Uint8ClampedArray, width: number, x: number, y: number) {
  const bytes = [...picture.slice((y * width + x) * 4, (y * width + x) * 4 + 3)];
  return `#${bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

test('it reads land, parks, water and roads', () => {
  const rows = ['~~~~~.', '~~~~~.', '~~~~#p'];
  expect(readGround(drawn(rows), gridOf(rows), 2)).toEqual(draw(rows));
});

test('ponds are left out, but not water that goes on past the edge', () => {
  const rows = ['~~....', '......', '...~..', '......', '......'];
  expect(readGround(drawn(rows), gridOf(rows), 2)).toEqual(
    draw(['~~....', '......', '......', '......', '......']),
  );
});

test('the sea has a shore, and a stream doesn’t', () => {
  const rows = ['~~~~~.....~..', '~~~~~.....~..', '~~~~~.....~..'];
  const scene = { ground: draw(rows), stops: [], isTrail: true, colors: lightColors };
  const picture = paintMap(gridOf(rows), scene);
  const across = (x: number) => colorAt(picture, 13, x, 1);
  expect([across(4), across(5)]).toEqual([paint.foam, paint.coast]);
  expect(across(10)).toBe(paint.sea);
  expect([across(9), across(11)]).not.toContain(paint.coast);
});

const land = Array.from({ length: 11 }, () => '.'.repeat(24));

test('stops on a day are filled dots, joined by a trail. In Maybe they’re rings with nothing between', () => {
  const colorOf = (isTrail: boolean, x: number) => {
    const stops: [number, number][] = [
      [5, 5],
      [18, 5],
    ];
    const scene = { ground: draw(land), stops, isTrail, colors: lightColors };
    return colorAt(paintMap(gridOf(land), scene), 24, x, 5);
  };
  expect(colorOf(true, 5)).toBe(lightColors.accent.toUpperCase());
  expect([10, 11, 12, 13].map((x) => colorOf(true, x))).toContain(lightColors.text);
  expect([colorOf(false, 5), colorOf(false, 3)]).toEqual([lightColors.card, lightColors.text]);
  expect([10, 11, 12, 13].map((x) => colorOf(false, x))).not.toContain(lightColors.text);
});

test('stops off the edge of the map don’t break it', () => {
  const stops: [number, number][] = [
    [-40, 5],
    [60, -9],
  ];
  const scene = { ground: draw(land), stops, isTrail: true, colors: lightColors };
  expect(paintMap(gridOf(land), scene)).toHaveLength(24 * 11 * 4);
});

test('one picture turns into another a few pixels at a time', () => {
  const grid = { width: 4, height: 4 };
  const [from, to] = [0, 200].map((value) => new Uint8ClampedArray(64).fill(value));
  const changed = (part: number) => dissolve(from, to, grid, part).filter((byte) => byte).length;
  expect([changed(0), changed(0.5), changed(1)]).toEqual([0, 32, 64]);
});
