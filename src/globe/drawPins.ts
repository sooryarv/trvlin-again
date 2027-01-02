import { ditherAt, PIXEL } from '@/theme';
import type { Colors } from '@/theme';
import type { TripGroup } from '@/trips';

import type { Ball } from './outlines';
import { faceViewer, toVector } from './sphere';
import type { GlobeView } from './sphere';
import { spreadPins } from './spreadPins';
import type { GlobePin } from './types';

/** Pins this close to the edge of the globe don't show yet. */
const EDGE = 0.06;
/** How far off the canvas a pin can be and still show a bit of itself. */
const OVER = 20;

type Dot = [x: number, y: number];

/** Turns a picture made of text into dots around its middle. */
const sprite = (rows: string[]): Dot[] =>
  rows.flatMap((row, y) =>
    [...row].flatMap((mark, x): Dot[] =>
      mark === '#' ? [[x - (row.length >> 1), y - (rows.length >> 1)]] : [],
    ),
  );

/** A house, and the same shapes as `GroupMark`: a target, a dot, a dashed ring and an X. */
const PINS: Record<TripGroup | 'home', Dot[]> = {
  home: sprite([
    '.....#.....',
    '....###....',
    '...#####...',
    '..#######..',
    '.#########.',
    '###########',
    '..#######..',
    '..###.###..',
    '..###.###..',
    '..###.###..',
  ]),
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
const LAYERS: GlobePin['group'][] = ['home', 'past', 'possible', 'upcoming', 'now'];

/** A ring that spreads from a pin that just turned into an X. `part` goes from 0 to 1. */
export type Ring = { id: string; part: number };

/** Where a pin ended up, in points from the top left of the globe's canvas. */
export type PlacedPin = { pin: GlobePin; x: number; y: number };

type Shown = {
  view: GlobeView;
  ball: Ball;
  pins: GlobePin[];
  chosenId: string | null;
  /** How high above its place the house still is, in big pixels. */
  homeLift: number;
  ring: Ring | null;
  colors: Colors;
};

/** Where a place is on the canvas, and how far it faces us. */
export function spotOn(
  { x, y, radius }: Ball,
  view: GlobeView,
  latitude: number,
  longitude: number,
) {
  const [right, up, towards] = faceViewer(toVector(latitude, longitude), view);
  return { x: x + right * radius, y: y - up * radius, towards, isNear: towards > EDGE };
}

/** Draws the pins on the near side. Returns where they ended up, so taps can find them. */
export function drawPins(
  canvas: CanvasRenderingContext2D,
  { view, ball, pins, chosenId, homeLift, ring, colors }: Shown,
): PlacedPin[] {
  const { width, height } = canvas.canvas;
  const near = pins
    .map((pin) => ({ pin, spot: spotOn(ball, view, pin.latitude, pin.longitude) }))
    // A little way round from the edge, so pins don't hang off the side.
    .filter(
      ({ spot: { x, y, isNear } }) =>
        isNear && x > -OVER && y > -OVER && x < width + OVER && y < height + OVER,
    )
    .map(({ pin, spot: { x, y, towards } }) => ({
      pin,
      home: { x, y, inView: Math.min(1, (towards - EDGE) * 4) },
    }));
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

  const ringed = placed.find(({ pin }) => pin.id === ring?.id);
  if (ring && ringed) paintRing(canvas, ringed.spot, ring.part, inkOf(ringed.pin, colors));

  for (const { pin, spot } of placed) {
    const lift = pin.group === 'home' ? homeLift : 0;
    const [x, y] = [Math.floor(spot.x), Math.floor(spot.y - lift)];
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
    stamp(shape, inkOf(pin, colors));
  }
  return placed.map(({ pin, spot }) => ({ pin, x: spot.x * PIXEL, y: spot.y * PIXEL }));
}

const inkOf = ({ group }: GlobePin, colors: Colors) =>
  group === 'home' ? colors.text : colors.groups[group];

/** A ring that grows and loses more and more of its pixels. */
function paintRing(
  canvas: CanvasRenderingContext2D,
  spot: { x: number; y: number },
  part: number,
  color: string,
) {
  const radius = 5 + 13 * (1 - (1 - part) ** 2);
  canvas.fillStyle = color;
  for (let y = -Math.ceil(radius); y <= radius; y++) {
    for (let x = -Math.ceil(radius); x <= radius; x++) {
      const isOnRing = Math.abs(Math.hypot(x, y) - radius) < 1;
      const [left, top] = [Math.floor(spot.x) + x, Math.floor(spot.y) + y];
      if (isOnRing && ditherAt(left, top) > part) canvas.fillRect(left, top, 1, 1);
    }
  }
}
