import type { Colors } from '@/theme';

/** What each big pixel of a small map shows. */
export const Ground = { land: 0, park: 1, sea: 2, road: 3 } as const;
type Kind = (typeof Ground)[keyof typeof Ground];

/** How many big pixels there are across and down. They're always listed row by row. */
export type Grid = { width: number; height: number };
type Dot = [x: number, y: number];

/** The dot pattern old games used to blend two colours. */
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const ditherAt = (x: number, y: number) => DITHER[(y % 4) * 4 + (x % 4)];

/** Water with fewer pixels than this is a pond or a fountain, and would only look like a mistake. */
const SMALLEST_WATER = 14;

/** How many pixels it takes to get from the shore to deep water. */
const SHELF = 9;

/**
 * Reads a plain map, drawn in pure red, green, blue and white, into one kind for
 * each big pixel. Each covers a square of `samples` by `samples` dots, and it takes
 * their average, so a road or shore lands where most of it is.
 */
export function readGround(drawn: Uint8ClampedArray, grid: Grid, samples: number): Kind[] {
  const { width, height } = grid;
  const kinds: Kind[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let [red, green, blue] = [0, 0, 0];
      for (let row = y * samples; row < (y + 1) * samples; row++) {
        for (let column = x * samples; column < (x + 1) * samples; column++) {
          const at = (row * width * samples + column) * 4;
          red += drawn[at];
          green += drawn[at + 1];
          blue += drawn[at + 2];
        }
      }
      const full = 255 * samples * samples;
      // Roads are thin, so they win with less than half of the square.
      if (Math.min(red, green, blue) > full * 0.4) kinds.push(Ground.road);
      else if (blue > full / 2) kinds.push(Ground.sea);
      else if (green > full / 2) kinds.push(Ground.park);
      else kinds.push(Ground.land);
    }
  }
  return withoutPonds(kinds, grid);
}

type Scene = {
  ground: Kind[];
  /** Where each stop is, in big pixels, in order. */
  stops: Dot[];
  isTrail: boolean;
  colors: Colors;
};

/** Paints the map like a 16-bit game: sand, sea, parks, roads, the trail and a dot for each stop. */
export function paintMap(grid: Grid, { ground, stops, isTrail, colors }: Scene): Uint8ClampedArray {
  const { width, height } = grid;
  const paint = colors.pixelMap;
  const picture = new Uint8ClampedArray(width * height * 4);
  const isOn = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height;
  const at = (x: number, y: number) => (isOn(x, y) ? ground[y * width + x] : undefined);
  const put = ([x, y]: Dot, color: string) => {
    if (isOn(x, y)) picture.set(toBytes(color), (y * width + x) * 4);
  };

  const shore = distanceFromShore(ground, grid);
  const awayAt = (x: number, y: number) => (isOn(x, y) ? shore[y * width + x] : 0);
  const beside = (x: number, y: number): Dot[] => [
    [x + 1, y],
    [x - 1, y],
    [x, y + 1],
    [x, y - 1],
  ];
  // A shore needs some water to belong to. Along a stream, two of them would hide it.
  const hasShore = (x: number, y: number) =>
    at(x, y) === Ground.sea &&
    [[x, y] as Dot, ...beside(x, y)].some((dot) => at(...dot) === Ground.sea && awayAt(...dot) > 1);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const away = shore[y * width + x];
      let color = paint.land;
      switch (at(x, y)) {
        case Ground.road:
          color = paint.road;
          break;
        case Ground.sea:
          if (away === 1) color = hasShore(x, y) ? paint.foam : paint.sea;
          else color = (away - 2.5) / 6 > ditherAt(x, y) ? paint.deepSea : paint.sea;
          break;
        case Ground.park: {
          // A shaded edge along the bottom, and a few tufts.
          const isEdge = at(x, y + 1) !== Ground.park;
          color = isEdge || speckle(x, y) < 0.06 ? paint.parkShade : paint.park;
          break;
        }
        default:
          color = speckle(x, y) < 0.05 ? paint.landSpeck : paint.land;
      }
      const isDry = at(x, y) === Ground.land || at(x, y) === Ground.park;
      if (isDry && beside(x, y).some((dot) => hasShore(...dot))) color = paint.coast;
      put([x, y], color);
    }
  }

  if (isTrail) {
    const steps = stops.slice(1).flatMap((stop, index) => line(stops[index], stop));
    steps.forEach((step) => square(3).forEach((dot) => put(plus(step, dot), colors.card)));
    steps.forEach((step, index) => {
      if (index % 5 < 3) put(step, colors.text);
    });
  }
  // Backwards, so the first stop ends up on top.
  for (const stop of [...stops].reverse()) {
    disc(7).forEach((dot) => put(plus(stop, dot), colors.card));
    disc(5).forEach((dot) => put(plus(stop, dot), isTrail ? colors.accent : colors.text));
    // A place in Maybe is a ring, the same shape as in the list.
    if (!isTrail) disc(3).forEach((dot) => put(plus(stop, dot), colors.card));
  }
  return picture;
}

/** Part of the way from one picture to another. Pixels switch a few at a time, in the dot pattern. */
export function dissolve(
  from: Uint8ClampedArray,
  to: Uint8ClampedArray,
  { width }: Grid,
  part: number,
): Uint8ClampedArray {
  const mix = from.slice();
  for (let i = 0; i < to.length / 4; i++) {
    if (ditherAt(i % width, Math.floor(i / width)) < part) {
      mix.set(to.subarray(i * 4, i * 4 + 4), i * 4);
    }
  }
  return mix;
}

/** Fills in water that's too small to recognise. */
function withoutPonds(ground: Kind[], { width, height }: Grid): Kind[] {
  const filled = [...ground];
  const seen = new Set<number>();
  for (let start = 0; start < ground.length; start++) {
    if (ground[start] !== Ground.sea || seen.has(start)) continue;
    // Grows as it goes, until it holds every pixel of this one piece of water.
    const pond = [start];
    let isWhole = true;
    seen.add(start);
    for (const i of pond) {
      const [x, y] = [i % width, Math.floor(i / width)];
      for (const [right, down] of square(3)) {
        const [nextX, nextY] = [x + right, y + down];
        // Water that goes on past the edge may well be big, so leave it.
        if (nextX < 0 || nextY < 0 || nextX >= width || nextY >= height) isWhole = false;
        else {
          const next = nextY * width + nextX;
          if (ground[next] !== Ground.sea || seen.has(next)) continue;
          seen.add(next);
          pond.push(next);
        }
      }
    }
    if (isWhole && pond.length < SMALLEST_WATER) pond.forEach((i) => (filled[i] = Ground.land));
  }
  return filled;
}

/** For each sea pixel, how many steps it is to dry land. A bridge isn't land. */
function distanceFromShore(ground: Kind[], { width, height }: Grid): number[] {
  const away: number[] = ground.map((kind) =>
    kind === Ground.land || kind === Ground.park ? 0 : SHELF,
  );
  // Once from the top left and once from the bottom right reaches every pixel.
  const closer = (i: number, x: number, y: number, step: 1 | -1) => {
    const beside = x - step >= 0 && x - step < width ? away[i - step] : SHELF;
    const above = y - step >= 0 && y - step < height ? away[i - step * width] : SHELF;
    away[i] = Math.min(away[i], beside + 1, above + 1);
  };
  for (let i = 0; i < away.length; i++) closer(i, i % width, Math.floor(i / width), 1);
  for (let i = away.length - 1; i >= 0; i--) closer(i, i % width, Math.floor(i / width), -1);
  return away;
}

/** The pixels between two dots, one step at a time. */
function line([fromX, fromY]: Dot, [toX, toY]: Dot): Dot[] {
  const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY));
  return Array.from({ length: steps }, (_, step): Dot => [
    Math.round(fromX + ((toX - fromX) * step) / steps),
    Math.round(fromY + ((toY - fromY) * step) / steps),
  ]);
}

const plus = ([x, y]: Dot, [right, down]: Dot): Dot => [x + right, y + down];

/** The dots of a square around its middle. */
const square = (size: number): Dot[] =>
  Array.from({ length: size * size }, (_, i): Dot => [
    (i % size) - (size >> 1),
    Math.floor(i / size) - (size >> 1),
  ]);

/** The same, without the corners. That's as round as it gets with this few pixels. */
const disc = (size: number): Dot[] =>
  square(size).filter(([x, y]) => size === 3 || Math.abs(x) + Math.abs(y) < size - 1);

/** A number from 0 to 1 that looks random but is always the same for a pixel. */
export function speckle(x: number, y: number): number {
  const mixed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return mixed - Math.floor(mixed);
}

const toBytes = (color: string) => [
  parseInt(color.slice(1, 3), 16),
  parseInt(color.slice(3, 5), 16),
  parseInt(color.slice(5, 7), 16),
  255,
];
