import { PIXEL } from '@/theme';
import type { Colors } from '@/theme';

import { pointOn, viewOf } from './flatView';
import type { FlatView } from './flatView';
import type { GroundMap } from './createGroundMap';
import { loadMapCode } from './loadMapCode';
import { dissolve, Ground, paintMap, readGround } from './pixelArt';
import type { Grid } from './pixelArt';
import { changesIn, EACH, hopHeight, prefersStill, waits } from './pinMoves';
import { SMALL_MAP } from './smallMapSize';
import type { MapStop } from './types';
import { whenBack } from './whenBack';

/** How many dots of the plain map are read for each pixel, both ways. */
const SAMPLES = 4;
const GRID = { width: SMALL_MAP.width / PIXEL, height: SMALL_MAP.height / PIXEL };

/** Room for the dots, and for the day's name along the bottom. */
const PADDING = { top: 14, right: 14, bottom: 42, left: 14 };
/** Never so close that a single stop loses its surroundings. */
const CLOSEST = 13;

/** A slow connection gets what there is after this long, in milliseconds, and the rest later. */
const PATIENCE = 1500;
const DISSOLVE = 320;

/** New places whose dots have hopped. Once is enough, also when the map leaves and comes back. */
const hopped = new Set<string>();

const plainLand = ({ width, height }: Grid) =>
  new Array<(typeof Ground)[keyof typeof Ground]>(width * height).fill(Ground.land);

/** What `SmallMap.web.tsx` can ask the small map to do. */
export type SmallMapHandle = {
  show: (stops: MapStop[], isTrail: boolean, newIds: string[]) => void;
  setColors: (colors: Colors) => void;
  /** What it's looking at, once there's something to look at. */
  view: () => FlatView | null;
  /** The colour of every pixel, once there's something to see. */
  picture: () => Uint8ClampedArray | null;
  /** Plain land in the same style, to put around the picture. */
  land: (grid: Grid) => Uint8ClampedArray;
  remove: () => void;
};

/**
 * Draws a small pixel-art map on a canvas. The stops and the trail are there from the
 * start. The land follows, from a plain version of the real map that's drawn inside
 * `hidden`, out of sight, and then painted again in big pixels.
 */
export function createSmallMap(
  canvas: HTMLCanvasElement,
  hidden: HTMLElement,
  startColors: Colors,
): SmallMapHandle | null {
  const brush = canvas.getContext('2d');
  const reader = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!brush || !reader) return null;
  canvas.width = GRID.width;
  canvas.height = GRID.height;
  reader.canvas.width = GRID.width * SAMPLES;
  reader.canvas.height = GRID.height * SAMPLES;

  let colors = startColors;
  let stops: MapStop[] = [];
  let isTrail = true;
  /** Stops whose dots will hop as soon as they're on the picture. */
  let hopping: string[] = [];
  let view: FlatView | null = null;
  let shown = '';
  /** Plain land until the map data arrives, so there's a trail to see from the start. */
  let ground = plainLand(GRID);
  let picture: Uint8ClampedArray | null = null;
  let frame = 0;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  let map: GroundMap | null = null;
  let isStarting = false;
  let isRemoved = false;
  /** Something didn't arrive, so it's worth trying again later. */
  let isMissing = false;

  const put = (bytes: Uint8ClampedArray) =>
    brush.putImageData(new ImageData(new Uint8ClampedArray(bytes), GRID.width), 0, 0);

  const pictureOf = (from: FlatView, heights?: number[]) =>
    paintMap(GRID, {
      ground,
      stops: stops.map((stop): [number, number] => {
        const [x, y] = pointOn(stop, from, SMALL_MAP);
        return [Math.floor(x / PIXEL), Math.floor(y / PIXEL)];
      }),
      heights,
      isTrail,
      colors,
    });

  /** Paints the map again, and changes from the last picture to the new one in a few steps. */
  function paint() {
    if (!view) return;
    const from = picture;
    const to = pictureOf(view);
    picture = to;
    cancelAnimationFrame(frame);
    if (!from) return put(to);

    let start: number | null = null;
    const next = (now: number) => {
      start ??= now;
      const part = Math.min(1, (now - start) / DISSOLVE);
      put(dissolve(from, to, GRID, part));
      if (part < 1) frame = requestAnimationFrame(next);
      else hop();
    };
    frame = requestAnimationFrame(next);
  }

  /** The dots of new and moved places hop, one big pixel at a time. */
  function hop() {
    const delays = waits(hopping.length);
    const delayOf = new Map(hopping.map((id, index) => [id, delays[index]]));
    hopping = [];
    if (!view || delayOf.size === 0 || prefersStill()) return;

    const from = view;
    let start: number | null = null;
    let last = '';
    const next = (now: number) => {
      start ??= now;
      const elapsed = now - start;
      const isOver = elapsed > Math.max(...delays) + EACH;
      const heights = stops.map(({ id }) =>
        hopHeight((elapsed - (delayOf.get(id) ?? Infinity)) / EACH),
      );
      // Most frames look the same as the one before, because the pixels are so big.
      if (isOver) put(picture!);
      else if (heights.join() !== last) put(pictureOf(from, heights));
      last = heights.join();
      if (!isOver) frame = requestAnimationFrame(next);
    };
    frame = requestAnimationFrame(next);
  }

  /** The browser clears the hidden map after each frame, so this has to run while it's drawing. */
  function read(plain: HTMLCanvasElement) {
    clearTimeout(waiting);
    const { width, height } = reader!.canvas;
    reader!.drawImage(plain, 0, 0, width, height);
    ground = readGround(reader!.getImageData(0, 0, width, height).data, GRID, SAMPLES);
    paint();
  }

  function waitForMap() {
    clearTimeout(waiting);
    waiting = setTimeout(() => map?.drawNow(), PATIENCE);
  }

  /** Starts the hidden map. Without it, the stops on plain land still say something. */
  async function start() {
    if (isStarting) return;
    isStarting = true;
    isMissing = false;
    try {
      const { createGroundMap } = await loadMapCode();
      if (isRemoved || !view) return;
      map = createGroundMap(hidden, {
        view,
        road: PIXEL * 1.15,
        sharpness: SAMPLES / PIXEL,
        onDrawn: read,
        onError: () => (isMissing = true),
      });
      waitForMap();
    } catch {
      isMissing = true;
    } finally {
      isStarting = false;
    }
  }

  /** Points the hidden map at the places. The old picture stays until the new one is ready. */
  function look(next: FlatView) {
    view = next;
    if (map) {
      map.look(next);
      waitForMap();
    } else {
      paint();
      void start();
    }
  }

  const stopWaiting = whenBack(() => {
    if (!isMissing) return;
    map?.remove();
    map = null;
    void start();
  });

  return {
    show(nextStops, nextIsTrail, newIds) {
      // Compare the places themselves, so redrawing the screen never redraws the map.
      const next = JSON.stringify([nextStops, nextIsTrail]);
      if (next === shown || nextStops.length === 0) return;
      shown = next;
      const ids = (list: MapStop[]) => list.map(({ id }) => id);
      const { isOtherDay, arrived, moved } = changesIn(ids(stops), ids(nextStops));
      const fresh = ids(nextStops).filter((id) => newIds.includes(id) && !hopped.has(id));
      fresh.forEach((id) => hopped.add(id));
      hopping = [...new Set(isOtherDay ? fresh : [...fresh, ...arrived, ...moved])];
      stops = nextStops;
      isTrail = nextIsTrail;
      const nextView = viewOf(stops, SMALL_MAP, PADDING, CLOSEST);
      if (JSON.stringify(nextView) === JSON.stringify(view)) paint();
      else look(nextView);
    },
    setColors(next) {
      if (next === colors) return;
      colors = next;
      paint();
    },
    view: () => view,
    picture: () => picture,
    land: (grid) => paintMap(grid, { ground: plainLand(grid), stops: [], isTrail: false, colors }),
    remove() {
      isRemoved = true;
      stopWaiting();
      cancelAnimationFrame(frame);
      clearTimeout(waiting);
      map?.remove();
    },
  };
}
