import type { Ball } from './outlines';
import { placeAt, RADIANS, turnBetween } from './sphere';
import type { GlobeView } from './sphere';
import type { Box } from './world';

/** Where the big globe is on the screen, how big it is, and what it faces. */
export type Camera = GlobeView & Ball;

/** How far the globe leans at most, so north always stays up. */
const MAX_TILT = 80;
const keep = (least: number, value: number, most: number) => Math.max(least, Math.min(most, value));

/** Turns the globe with a finger, so the ground under it goes along. Distances are in big pixels. */
export function slide(camera: Camera, across: number, down: number): Camera {
  const degree = camera.radius * RADIANS;
  // Further north, the same way across the ground is more degrees. Near a pole it gets too wild.
  const shrink = Math.max(0.3, Math.cos(camera.tilt * RADIANS));
  return {
    ...camera,
    longitude: turnBetween(0, camera.longitude - across / degree / shrink),
    tilt: keep(-MAX_TILT, camera.tilt + down / degree, MAX_TILT),
  };
}

const groundAt = (camera: Camera, x: number, y: number) =>
  placeAt((x - camera.x) / camera.radius, (camera.y - y) / camera.radius, camera);

/** Makes the globe bigger or smaller, and keeps the ground at a spot where it is. */
export function zoomAt(camera: Camera, radius: number, x: number, y: number): Camera {
  const sized = { ...camera, radius };
  const was = groundAt(camera, x, y);
  const now = groundAt(sized, x, y);
  if (!was || !now) return sized;
  return {
    ...sized,
    longitude: turnBetween(0, camera.longitude + turnBetween(now.longitude, was.longitude)),
    tilt: keep(-MAX_TILT, camera.tilt + was.latitude - now.latitude, MAX_TILT),
  };
}

/**
 * One moment of a flight. `part` goes from 0 to 1. On a long way it pulls back a little halfway,
 * by `dip`, so you can see where you're going.
 */
export function flyBetween(from: Camera, to: Camera, part: number, dip: number): Camera {
  const growth = to.radius / from.radius;
  // How much of the way is left. While the size changes this isn't a straight line, or the place
  // you're going to would swing off the screen.
  const left =
    Math.abs(growth - 1) < 0.02 ? 1 - part : (growth ** -part - 1 / growth) / (1 - 1 / growth);
  const between = (start: number, end: number) => start + (end - start) * part;
  return {
    longitude: turnBetween(0, to.longitude - turnBetween(from.longitude, to.longitude) * left),
    tilt: to.tilt + (from.tilt - to.tilt) * left,
    radius: from.radius * growth ** part * (1 - dip * Math.sin(Math.PI * part)),
    x: between(from.x, to.x),
    y: between(from.y, to.y),
  };
}

/** How much to pull back on the way, from nothing to three quarters, for a screen this wide. */
export function dipBetween(from: Camera, to: Camera, width: number): number {
  const across = turnBetween(from.longitude, to.longitude) * Math.cos(to.tilt * RADIANS);
  const far = Math.hypot(across, to.tilt - from.tilt) * from.radius * RADIANS;
  return keep(0, (far - width) / (width * 4), 1) * 0.75;
}

/** A tiny country gets this many degrees around it, so you can see where you are. */
const SURROUNDINGS = 6;

/** Where to look, and how big the globe has to be, for a country to fill a screen. */
export function frameFor(
  [west, south, east, north]: Box,
  width: number,
  height: number,
): GlobeView & { radius: number } {
  const tilt = (south + north) / 2;
  const across = Math.max(SURROUNDINGS, (east - west) * Math.cos(tilt * RADIANS));
  const up = Math.max(SURROUNDINGS, north - south);
  return {
    longitude: turnBetween(0, (west + east) / 2),
    tilt: keep(-MAX_TILT, tilt, MAX_TILT),
    radius: Math.min(width / across, height / up) / RADIANS,
  };
}
