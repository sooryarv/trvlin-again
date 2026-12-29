import type { Colors } from '@/theme';
import type { TripGroup } from '@/trips';

import coastlines from './land.json';
import { faceViewer, isInside, toVector, wrapAround } from './sphere';
import type { GlobeView } from './sphere';
import { spreadPins } from './spreadPins';
import type { GlobePin } from './types';

/** How many points wide each square pixel is. */
export const PIXEL = 2;
/** Room around the globe for pins on its edge, in our big pixels. */
export const MARGIN = 2.5;

/** Pins this close to the edge of the globe don't show yet. */
const EDGE = 0.06;

type Dot = [x: number, y: number];

/** Turns a picture made of text into dots around its middle. */
const sprite = (rows: string[]): Dot[] =>
  rows.flatMap((row, y) =>
    [...row].flatMap((mark, x): Dot[] =>
      mark === '#' ? [[x - (row.length >> 1), y - (rows.length >> 1)]] : [],
    ),
  );

/** The same shapes as `GroupMark`: a target, a dot, a dashed ring and an X. */
const PINS: Record<TripGroup, Dot[]> = {
  now: sprite([
    '..#####..',
    '.##...##.',
    '##.....##',
    '#..###..#',
    '#..###..#',
    '#..###..#',
    '##.....##',
    '.##...##.',
    '..#####..',
  ]),
  upcoming: sprite(['..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..']),
  possible: sprite([
    '..##.##..',
    '.##...##.',
    '##.....##',
    '#.......#',
    '.........',
    '#.......#',
    '##.....##',
    '.##...##.',
    '..##.##..',
  ]),
  past: sprite(['##...##', '###.###', '.#####.', '..###..', '.#####.', '###.###', '##...##']),
};
/** Fills the hollow pins, so the map doesn't show through them. */
const DISC = sprite(['..#####..', '.#######.', ...Array(5).fill('#########'), '.#######.', '..#####..']);
/** How far apart pins should be, so their outlines don't touch, and how far one may move for that. */
const SPACE = { gap: 12, reach: 14 };
const NEIGHBOURS: Dot[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** The order pins are drawn in, so the current trip ends up on top. */
const LAYERS: TripGroup[] = ['past', 'possible', 'upcoming', 'now'];

/** The dot pattern old games used to blend two colours. */
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

const COASTS = coastlines.map((coast) => ({ coast, points: wrapAround(coast) }));

export type Scene = {
  view: GlobeView;
  pins: GlobePin[];
  chosenId: string | null;
  colors: Colors;
};

/** Where a pin ended up, in points from the top left of the globe. */
export type PlacedPin = { pin: GlobePin; x: number; y: number };

/**
 * Paints the globe small, one dot for each big pixel, and lets the browser
 * enlarge it. Returns the pins on the near side, so taps can find them.
 */
export function drawGlobe(
  canvas: CanvasRenderingContext2D,
  mask: CanvasRenderingContext2D,
  { view, pins, chosenId, colors }: Scene,
): PlacedPin[] {
  const size = canvas.canvas.width;
  const middle = size / 2;
  const radius = middle - MARGIN;
  const place = ([right, up]: readonly number[]): Dot => [
    middle + right * radius,
    middle - up * radius,
  ];

  const isLand = findLand(mask, view, middle, radius);
  paintBall(canvas, isLand, radius, colors);

  const near = pins
    .map((pin) => ({ pin, spot: faceViewer(toVector(pin.latitude, pin.longitude), view) }))
    // A little way round from the edge, so pins don't hang off the side.
    .filter(({ spot }) => spot[2] > EDGE)
    .map(({ pin, spot }) => {
      const [x, y] = place(spot);
      return { pin, home: { x, y, inView: Math.min(1, (spot[2] - EDGE) * 4) } };
    });
  const moved = spreadPins(near.map(({ home }) => home), SPACE);
  const placed = near
    .map(({ pin, home }, index) => ({ pin, home, spot: moved[index] }))
    .sort((a, b) => {
      const layer = ({ pin }: { pin: GlobePin }) =>
        pin.id === chosenId ? LAYERS.length : LAYERS.indexOf(pin.group);
      return layer(a) - layer(b);
    });

  // A pin that had to move keeps a short line to where it belongs.
  canvas.fillStyle = colors.text;
  for (const { home, spot } of placed) {
    const steps = Math.ceil(Math.hypot(spot.x - home.x, spot.y - home.y));
    for (let step = 0; step <= steps && steps > 1; step++) {
      const part = step / steps;
      const x = Math.floor(home.x + (spot.x - home.x) * part);
      canvas.fillRect(x, Math.floor(home.y + (spot.y - home.y) * part), 1, 1);
    }
  }

  for (const { pin, spot } of placed) {
    const [x, y] = [Math.floor(spot.x), Math.floor(spot.y)];
    const stamp = (dots: Dot[], color: string) => {
      canvas.fillStyle = color;
      for (const [dx, dy] of dots) canvas.fillRect(x + dx, y + dy, 1, 1);
    };
    const grow = (dots: Dot[]) =>
      dots.concat(...dots.map(([dx, dy]) => NEIGHBOURS.map(([a, b]): Dot => [dx + a, dy + b])));
    const shape = PINS[pin.group];
    const isHollow = pin.group === 'now' || pin.group === 'possible';
    const edge = grow(isHollow ? DISC : shape);
    // The chosen pin gets a second, darker outline.
    if (pin.id === chosenId) stamp(grow(edge), colors.text);
    stamp(edge, colors.card);
    stamp(shape, colors.groups[pin.group]);
  }
  return placed.map(({ pin, spot }) => ({ pin, x: spot.x * PIXEL, y: spot.y * PIXEL }));
}

type Test = (x: number, y: number) => boolean;

/** Fills in the land on a hidden canvas, then answers whether a pixel is land. */
function findLand(
  mask: CanvasRenderingContext2D,
  view: GlobeView,
  middle: number,
  radius: number,
): Test {
  const size = mask.canvas.width;
  mask.clearRect(0, 0, size, size);
  const farSide = [((((view.longitude + 360) % 360) + 360) % 360) - 180, -view.tilt] as const;

  for (const { coast, points } of COASTS) {
    const seen = points.map((point) => faceViewer(point, view));
    if (seen.every(([, , towards]) => towards < 0)) continue;

    // Where a coast goes round the back, follow the rim until it comes out again.
    const path = new Path2D();
    let rimAngle: number | null = null;
    for (const [right, up, towards] of [...seen, seen[0]]) {
      if (towards >= 0) {
        path.lineTo(middle + right * radius, middle - up * radius);
        rimAngle = null;
        continue;
      }
      const angle = Math.atan2(-up, right);
      if (rimAngle === null) {
        path.lineTo(middle + Math.cos(angle) * radius, middle + Math.sin(angle) * radius);
      } else {
        const turn = angle - rimAngle;
        const step = turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI));
        path.arc(middle, middle, radius, rimAngle, rimAngle + step, step < 0);
      }
      rimAngle = angle;
    }
    // Land that covers the middle of the far side is on the outside of its outline.
    if (isInside(coast, ...farSide)) {
      path.closePath();
      path.moveTo(middle + radius, middle);
      path.arc(middle, middle, radius, 0, 2 * Math.PI);
    }
    mask.fill(path, 'evenodd');
  }

  const { data } = mask.getImageData(0, 0, size, size);
  return (x, y) => x >= 0 && y >= 0 && x < size && y < size && data[(y * size + x) * 4 + 3] > 127;
}

/** What each pixel is before any land goes on: a tone from 0 to 2, or one of these. */
const RIM = 3;
const OUTSIDE = 4;
let shading = { size: 0, pixels: new Uint8Array() };

/** The light never moves, so this only has to be worked out once for each size. */
function shadeBall(size: number, radius: number): Uint8Array {
  if (shading.size === size) return shading.pixels;
  const pixels = new Uint8Array(size * size).fill(OUTSIDE);
  const middle = size / 2;
  const isBall: Test = (x, y) => Math.hypot(x + 0.5 - middle, y + 0.5 - middle) <= radius;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!isBall(x, y)) continue;
      // The light comes from the top left.
      const right = (x + 0.5 - middle) / radius;
      const up = (middle - y - 0.5) / radius;
      const towards = Math.sqrt(Math.max(0, 1 - right ** 2 - up ** 2));
      const shade = (1 - (towards * 0.74 - right * 0.45 + up * 0.5)) * 2.1;
      const tone = Math.floor(shade + DITHER[(y & 3) * 4 + (x & 3)]);
      const isRim = NEIGHBOURS.some(([dx, dy]) => !isBall(x + dx, y + dy));
      pixels[y * size + x] = isRim ? RIM : Math.max(0, Math.min(2, tone));
    }
  }
  shading = { size, pixels };
  return pixels;
}

/** A colour as the one number a canvas stores for it: alpha, blue, green, red. */
function toPixel(hex: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return ((255 << 24) | (blue << 16) | (green << 8) | red) >>> 0;
}

/** Colours every pixel of the ball. This runs on every frame, so it does as little as it can. */
function paintBall(
  canvas: CanvasRenderingContext2D,
  isLand: Test,
  radius: number,
  { globe }: Colors,
) {
  const size = canvas.canvas.width;
  const shades = shadeBall(size, radius);
  const picture = canvas.createImageData(size, size);
  const pixels = new Uint32Array(picture.data.buffer);
  const [sea, land] = [globe.sea.map(toPixel), globe.land.map(toPixel)];
  const [foam, cliff, rim] = [globe.foam, globe.cliff, globe.rim].map(toPixel);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const shade = shades[y * size + x];
      if (shade === OUTSIDE) continue;
      let color = sea[shade];
      if (shade === RIM) color = rim;
      else if (isLand(x, y)) color = isLand(x, y + 1) ? land[shade] : cliff;
      else if (isLand(x - 1, y) || isLand(x + 1, y) || isLand(x, y - 1) || isLand(x, y + 1)) {
        color = foam;
      }
      pixels[y * size + x] = color;
    }
  }
  canvas.putImageData(picture, 0, 0);
}
