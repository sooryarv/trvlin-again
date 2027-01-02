import { PIXEL } from '@/theme';

import type { Camera } from './camera';
import { spotOn } from './drawPins';
import { isInside, placeAt, RADIANS } from './sphere';
import type { Land, World } from './world';

/** A country smaller than this can be hit beside it too, in points. Apple asks for 44. */
const TARGET = 44;
/** One of yours wins from a neighbour that's this much closer, because its colour catches the eye. */
const HEAD_START = 5;
/** Smaller than this, in points, there's nothing to see, so there's nothing to tap either. */
const VISIBLE = 5;

/** Whether a place is in a country. A hole, like Lesotho in South Africa, isn't. */
function holds({ shapes }: Land, latitude: number, longitude: number): boolean {
  const around = shapes.filter((shape) =>
    [-360, 0, 360].some((turn) => isInside(shape, longitude + turn, latitude)),
  );
  return around.length % 2 === 1;
}

/** How wide a country is on the screen, or how tall if that's more. In points. */
export function sizeOnScreen({ box: [west, south, east, north] }: Land, { radius }: Camera) {
  const across = (east - west) * Math.cos(((south + north) / 2) * RADIANS);
  return Math.max(across, north - south) * radius * RADIANS * PIXEL;
}

/**
 * The country someone tapped. Small ones are easy to miss with a finger, so a tap beside one
 * counts too, and then the nearest wins.
 */
export function findCountry(
  world: World,
  camera: Camera,
  { x, y }: { x: number; y: number },
  isMine: (code: string) => boolean,
): string | null {
  const { radius } = camera;
  const place = placeAt((x - camera.x) / radius, (camera.y - y) / radius, camera);
  let [found, best]: [string | null, number] = [null, Infinity];

  for (const [code, land] of Object.entries(world.lands)) {
    const isHit = place !== null && holds(land, place.latitude, place.longitude);
    const size = sizeOnScreen(land, camera);
    let away = isHit ? 0 : Infinity;
    if (!isHit && size < TARGET && (size > VISIBLE || isMine(code))) {
      const spot = spotOn(camera, camera, ...land.at);
      const gap = Math.hypot(spot.x - x, spot.y - y) * PIXEL;
      if (spot.isNear && gap < TARGET / 2) away = Math.max(0, gap - size / 2);
    }
    const score = away - (isMine(code) ? HEAD_START : 0);
    if (score < best) [found, best] = [code, score];
  }
  return found;
}
