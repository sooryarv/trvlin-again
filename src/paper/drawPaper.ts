import { ditherAt, PIXEL, toBytes } from '@/theme';
import type { Colors } from '@/theme';

import { makeClouds, makeLand, TILE } from './noise';
import type { Land } from './noise';

type Paint = Colors['paper'];
/** Red, green, blue and see-through for each dot, row by row. */
type Picture = Uint8ClampedArray<ArrayBuffer>;

/** How far the burnt edge reaches into the page, in dots. */
const EDGE = 13;
/** No words come closer to the edge than this, so the paper can be darker there. */
const NO_WORDS = 6;
/** How far a fold shades the paper on either side of it. */
const FOLD = 4.5;
/** How far apart the folds across the map are. It has to fit into `TILE`. */
const FOLDS_APART = 120;

/** Colours every dot. Leave one out and you can see through it. */
function paint(width: number, height: number, colorAt: (x: number, y: number) => string | null) {
  const picture: Picture = new Uint8ClampedArray(width * height * 4);
  const known = new Map<string, number[]>();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const color = colorAt(x, y);
      if (color === null) continue;
      let bytes = known.get(color);
      if (!bytes) known.set(color, (bytes = toBytes(color)));
      picture.set(bytes, (y * width + x) * 4);
    }
  }
  return picture;
}

/** How much darker the paper is this far from a fold. */
const foldShade = (away: number) => Math.max(0, 1 - Math.abs(away) / FOLD) * 0.75;

/** How ragged the edges are. Worked out the first time, and the same for every page after that. */
let rags: Land | undefined;

/** The sheet itself, as big as the screen: ragged burnt edges, and a fold down the middle. */
export function paintParchment(width: number, height: number, colors: Paint): Picture {
  const tones = [...colors.tones, colors.scorched];
  const middle = width >> 1;
  const ragged = (rags ??= makeClouds(12, 0));
  return paint(width, height, (x, y) => {
    const near = Math.min(x, y, width - 1 - x, height - 1 - y);
    let shade = x === middle ? 0 : foldShade(x - middle);
    if (near < EDGE * 2) {
      const burn = 1 - (near + (ragged(x, y) - 0.5) * EDGE * 1.1) / EDGE;
      if (burn > 0.9) return colors.burnt;
      shade += Math.max(0, burn) * 2.6;
    }
    const tone = Math.floor(shade + 0.1 + ditherAt(x, y));
    return tones[Math.min(near < NO_WORDS ? 3 : 2, tone)];
  });
}

/** Above this it's land, on a map of nowhere. */
const SHORE = 0.5;
/** The dotted line that old maps draw a little way out to sea. */
const SHALLOWS = 0.455;

/** What's drawn on the sheet: stains, folds across and a coastline. It repeats without a seam. */
export function paintMapTile(colors: Paint): Picture {
  const at = makeLand([
    { size: 60, seed: 7, height: 0.7 },
    { size: 30, seed: 2, height: 0.22 },
    { size: 12, seed: 5, height: 0.08 },
  ]);
  const stains = makeClouds(40, 5);
  /** Whether the ground crosses this height between here and the next dot. */
  const crosses = (x: number, y: number, height: number) => {
    const isAbove = at(x, y) > height;
    return at(x + 1, y) > height !== isAbove || at(x, y + 1) > height !== isAbove;
  };

  return paint(TILE, TILE, (x, y) => {
    if (crosses(x, y, SHORE)) return colors.coast;
    if ((x + y) % 2 === 0 && crosses(x, y, SHALLOWS)) return colors.coast;
    const fold = (y % FOLDS_APART) - FOLDS_APART / 2;
    if (fold === 0) return colors.tones[0];
    const stain = Math.max(0, stains(x, y) - 0.42) * 2.1;
    const tone = Math.floor(stain + foldShade(fold) + ditherAt(x, y));
    return tone === 0 ? null : colors.tones[Math.min(2, tone)];
  });
}

/** A globe this many dots wide sits in a compass this many times as wide. */
export const COMPASS_SIZE = 1.28;
/** The compass's ring and its long and short points, compared with the globe. */
const RING = 1.12;
const LONG = 1.24;
const SHORT = 1.13;

/** A compass drawn around a globe. Its middle is there too, but the globe covers it. */
export function paintCompass(size: number, { compass }: Paint): Picture {
  const middle = size / 2;
  const globe = middle / COMPASS_SIZE;
  const ring = Math.round(globe * RING);

  /** Which part of a point this is, if any. Every point is a kite, dark on one half. */
  function pointAt(right: number, down: number, turn: number, long: number, wide: number) {
    const angle = Math.atan2(down, right) - turn;
    const step = Math.PI / 2;
    const off = angle - Math.round(angle / step) * step;
    const reach = Math.hypot(right, down);
    const [along, across] = [Math.cos(off) * reach, Math.sin(off) * reach];
    const room = (wide * (long - along)) / (long - wide) - Math.abs(across);
    if (along < wide || room < 0) return null;
    return across > 0 || room < 0.9 ? compass.dark : compass.pale;
  }

  return paint(size, size, (x, y) => {
    const [right, down] = [x + 0.5 - middle, y + 0.5 - middle];
    const away = Math.hypot(right, down);
    const point =
      pointAt(right, down, 0, globe * LONG, globe * 0.26) ??
      pointAt(right, down, Math.PI / 4, globe * SHORT, globe * 0.3);
    if (point) return point;
    if (Math.abs(away - ring) < 0.6 || Math.abs(away - ring + 4) < 0.6) return compass.line;
    if (away > ring || away < ring - 4) return null;
    // A short line every five degrees.
    const ticks = Math.PI / 36;
    const angle = Math.atan2(down, right);
    const off = Math.abs(angle - Math.round(angle / ticks) * ticks) * away;
    return off < 0.5 ? compass.line : null;
  });
}

/** Half of an X, in dots. */
const CROSS = 6;

/** The trail: a small square for every step, and an X where it says so. */
export function drawTrail(
  canvas: CanvasRenderingContext2D,
  steps: { x: number; y: number; isCross?: boolean }[],
  colors: Paint,
) {
  for (const { x, y, isCross } of steps) {
    canvas.fillStyle = isCross ? colors.cross : colors.trail;
    if (!isCross) canvas.fillRect(x, y, 2, 2);
    else {
      for (let i = 1 - CROSS; i < CROSS; i++) {
        canvas.fillRect(x + i - 1, y + i, 3, 2);
        canvas.fillRect(x + i - 1, y - i, 3, 2);
      }
    }
  }
}

/** The same length in dots, rounded up so there's never a gap at the end. */
export const toDots = (points: number) => Math.ceil(points / PIXEL);
