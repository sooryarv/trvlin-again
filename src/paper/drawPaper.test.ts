import { darkColors, lightColors } from '@/theme';

import { paintCompass, paintMapTile, paintParchment } from './drawPaper';
import { makeLand, TILE } from './noise';

const { paper } = lightColors;

/** The colours in part of a picture, or `null` where you can see through it. */
function colorsIn(
  picture: Uint8ClampedArray,
  width: number,
  isWanted: (x: number, y: number) => boolean,
) {
  const found = new Set<string | null>();
  for (let i = 0; i < picture.length; i += 4) {
    if (!isWanted((i / 4) % width, Math.floor(i / 4 / width))) continue;
    const hex = [...picture.slice(i, i + 3)].map((v) => v.toString(16).padStart(2, '0')).join('');
    found.add(picture[i + 3] ? `#${hex.toUpperCase()}` : null);
  }
  return found;
}

test('the paper is only burnt where there are never any words', () => {
  const [width, height] = [195, 400];
  const picture = paintParchment(width, height, paper);
  const inner = colorsIn(
    picture,
    width,
    (x, y) => Math.min(x, y, width - 1 - x, height - 1 - y) >= 8,
  );
  expect([...inner].every((color) => paper.tones.includes(color!))).toBe(true);
  expect(colorsIn(picture, width, () => true)).toContain(paper.burnt);
});

test('the hills carry on from one side of the map to the other', () => {
  const land = makeLand([{ size: 60, seed: 3, height: 1 }]);
  // The last dot is next to the first one again, so the step between them is as small as any.
  for (const at of [0, 77, 301]) {
    expect(Math.abs(land(TILE - 1, at) - land(0, at))).toBeLessThan(0.05);
    expect(Math.abs(land(at, TILE - 1) - land(at, 0))).toBeLessThan(0.05);
  }
});

test('the map has a coastline, and mostly lets the paper through', () => {
  const picture = paintMapTile(paper);
  const colors = colorsIn(picture, TILE, () => true);
  expect(colors).toContain(paper.coast);
  let clear = 0;
  for (let i = 3; i < picture.length; i += 4) clear += picture[i] === 0 ? 1 : 0;
  expect(clear / TILE ** 2).toBeGreaterThan(0.5);
});

test('the compass is the same from every side, and drawn in the colours for the mode', () => {
  const size = 176;
  const picture = paintCompass(size, darkColors.paper);
  const seen = (x: number, y: number) => picture[(y * size + x) * 4 + 3] > 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (seen(x, y) !== seen(size - 1 - y, x)) throw new Error(`differs at ${x}, ${y}`);
    }
  }
  const { line, dark, pale } = darkColors.paper.compass;
  expect(colorsIn(picture, size, () => true)).toEqual(new Set([null, line, dark, pale]));
});
