import type { Coordinates } from './types';

/** What a map is looking at: the place in the middle, and how far it's zoomed in. */
export type FlatView = Coordinates & { zoom: number };
export type Size = { width: number; height: number };
export type Padding = { top: number; right: number; bottom: number; left: number };

/** The whole world is this wide at zoom 0, in points, and doubles with each zoom level. */
const WORLD = 512;
const worldAt = (zoom: number) => WORLD * 2 ** zoom;

/** A place on a flat map of the world, from 0 to 1 both ways. This is the web's usual Mercator map. */
function flatten({ latitude, longitude }: Coordinates): [x: number, y: number] {
  const angle = (latitude * Math.PI) / 180;
  return [(longitude + 180) / 360, (1 - Math.asinh(Math.tan(angle)) / Math.PI) / 2];
}

function unflatten(x: number, y: number): Coordinates {
  return {
    latitude: (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI,
    longitude: x * 360 - 180,
  };
}

/** The closest view that keeps every place inside the padding. */
export function viewOf(
  places: Coordinates[],
  size: Size,
  padding: Padding,
  closest: number,
): FlatView {
  const spots = places.map(flatten);
  const across = spots.map(([x]) => x);
  const down = spots.map(([, y]) => y);
  const [left, right] = [Math.min(...across), Math.max(...across)];
  const [top, bottom] = [Math.min(...down), Math.max(...down)];

  const room = {
    width: size.width - padding.left - padding.right,
    height: size.height - padding.top - padding.bottom,
  };
  // One place, or several at the same spot, has no width. That's infinitely close, so `closest` wins.
  const scale = Math.min(room.width / (right - left), room.height / (bottom - top)) / WORLD;
  const zoom = Math.max(0, Math.min(closest, Math.log2(scale)));

  // Uneven padding means the middle of the places isn't the middle of the map.
  const world = worldAt(zoom);
  const x = (left + right) / 2 + (padding.right - padding.left) / 2 / world;
  const y = (top + bottom) / 2 + (padding.bottom - padding.top) / 2 / world;
  return { ...unflatten(x, y), zoom };
}

/** Where a place is on a map, in points from its top left corner. */
export function pointOn(place: Coordinates, view: FlatView, size: Size): [x: number, y: number] {
  const [x, y] = flatten(place);
  const [middleX, middleY] = flatten(view);
  const world = worldAt(view.zoom);
  return [size.width / 2 + (x - middleX) * world, size.height / 2 + (y - middleY) * world];
}
