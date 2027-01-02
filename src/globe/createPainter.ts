import { PIXEL } from '@/theme';
import type { Colors } from '@/theme';
import type { Country, CountryList } from '@/trips';

import { drawPins, spotOn } from './drawPins';
import type { PlacedPin, Ring } from './drawPins';
import type { Ball } from './outlines';
import { paintBall } from './paintBall';
import type { Shading } from './paintBall';
import { readBall } from './readBall';
import type { Listed } from './readBall';
import { RADIANS } from './sphere';
import type { GlobeView } from './sphere';
import type { GlobePin } from './types';
import type { Land, World } from './world';

export type { Listed };

/** Room around a globe for pins on its edge, in our big pixels. */
export const MARGIN = 2.5;

/** A country with fewer pixels than this gets a mark instead of its shape. */
const FEWEST = 5;

export type Scene = {
  view: GlobeView;
  ball: Ball;
  /** How close you are, from 0 to 1. Borders appear on the way, and the shade goes away. */
  detail?: number;
  /** Null until the borders are here. */
  world?: World | null;
  /** Your countries, and how much of each list's look they have. */
  listed?: Listed[];
  /** The country you picked. */
  chosen?: Land | null;
  pins?: GlobePin[];
  chosenId?: string | null;
  homeLift?: number;
  ring?: Ring | null;
  colors: Colors;
};

/** Your countries with their borders. Each one once, whichever lists it's on. */
export function listCountries(
  countries: Country[],
  world: World | null,
  amountOf: (country: Country) => number = () => 1,
): Listed[] {
  const listed = new Map<string, Listed>();
  for (const country of countries) {
    const land = world?.lands[country.code];
    if (!land) continue;
    const entry = listed.get(country.code) ?? { land, visited: 0, wishlist: 0 };
    listed.set(country.code, { ...entry, [country.list]: amountOf(country) });
  }
  return [...listed.values()];
}

/** How many pixels a country takes up when it faces us. */
const sizeOf = ({ area }: Land, { radius }: Ball) => area * (radius * RADIANS) ** 2;

export type Painter = {
  /** Gives the canvas another size, in big pixels. */
  resize: (width: number, height: number) => void;
  /** Paints one picture. Returns the pins on the near side, so taps can find them. */
  paint: (scene: Scene) => PlacedPin[];
};

/**
 * Paints globes small, one dot for each big pixel, and lets the browser enlarge them. Every globe
 * in the app is painted by this, so one can take over from another without a visible change.
 */
export function createPainter(canvas: HTMLCanvasElement): Painter | null {
  const brush = canvas.getContext('2d');
  const mask = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!brush || !mask) return null;
  let picture: ImageData | null = null;
  let pixels = new Uint8Array();
  let shading: Shading = { key: '', pixels };

  return {
    resize(width, height) {
      if (picture?.width === width && picture.height === height) return;
      for (const sized of [canvas, mask.canvas]) {
        sized.width = width;
        sized.height = height;
      }
      canvas.style.width = `${width * PIXEL}px`;
      canvas.style.height = `${height * PIXEL}px`;
      picture = brush.createImageData(width, height);
      pixels = new Uint8Array(width * height);
      shading = { key: '', pixels: new Uint8Array(width * height) };
    },
    paint({
      view,
      ball,
      detail = 0,
      world = null,
      listed = [],
      chosen = null,
      pins = [],
      chosenId = null,
      homeLift = 0,
      ring = null,
      colors,
    }) {
      if (!picture) return [];
      const isSmall = ({ land }: Listed) => sizeOf(land, ball) < FEWEST;
      readBall(mask, pixels, {
        view,
        ball,
        listed: listed.filter((country) => !isSmall(country)),
        world: detail > 0 ? world : null,
        chosen,
      });
      paintBall(picture, pixels, shading, ball, detail, colors);
      brush.putImageData(picture, 0, 0);
      for (const { land, ...amounts } of listed.filter(isSmall)) {
        const spot = spotOn(ball, view, ...land.at);
        if (spot.isNear) markSmall(brush, spot, amounts, colors);
      }
      if (chosen && sizeOf(chosen, ball) < FEWEST) {
        const spot = spotOn(ball, view, ...chosen.at);
        if (spot.isNear) circleSmall(brush, spot, colors);
      }
      return drawPins(brush, { view, ball, pins, chosenId, homeLift, ring, colors });
    },
  };
}

/** A dark ring around the country you picked, when it's too small for an outline of its own. */
function circleSmall(
  brush: CanvasRenderingContext2D,
  spot: { x: number; y: number },
  { text }: Colors,
) {
  const [x, y] = [Math.floor(spot.x), Math.floor(spot.y)];
  brush.fillStyle = text;
  for (const side of [-3, 3]) {
    brush.fillRect(x + side, y - 2, 1, 5);
    brush.fillRect(x - 2, y + side, 5, 1);
  }
}

/** A small mark for a country that has no shape at this size. */
function markSmall(
  brush: CanvasRenderingContext2D,
  spot: { x: number; y: number },
  amounts: Record<CountryList, number>,
  { globe }: Colors,
) {
  const [isVisited, isWished] = [amounts.visited > 0.5, amounts.wishlist > 0.5];
  if (!isVisited && !isWished) return;
  const [x, y] = [Math.floor(spot.x), Math.floor(spot.y)];
  brush.fillStyle = isVisited ? globe.visitedEdge : globe.wishlist;
  brush.fillRect(x - 1, y - 1, 3, 3);
  if (isVisited) {
    brush.fillStyle = globe.visited[0];
    brush.fillRect(x - 1, y, 3, 1);
    brush.fillRect(x, y - 1, 1, 3);
  }
  if (isWished) {
    brush.fillStyle = isVisited ? globe.goBack : globe.land[0];
    brush.fillRect(x, y, 1, 1);
  }
}
