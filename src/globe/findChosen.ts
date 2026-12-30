import type { Border } from '@/countries';
import { ditherAt } from '@/theme';
import type { CountryList } from '@/trips';

import { faceViewer, wrapAround } from './sphere';
import type { GlobeView, Vector } from './sphere';

/** A country, and how much of each list's look it has: 0 is not on that list, 1 is all of it. */
export type ChosenCountry = Border & Record<CountryList, number>;

/** What `findChosen` says about a pixel. It can be any of these together. */
export const VISITED = 1;
export const WISHLIST = 2;
export const LINE = 4;

/** More than half of a pixel, in one colour. */
const HALF = 110 * 255;

const wrapped = new WeakMap<number[], Vector[]>();

/** Outlines as points on the ball. They never change, so they're only worked out once. */
function pointsOf(shape: number[]): Vector[] {
  const known = wrapped.get(shape);
  if (known) return known;
  const points = wrapAround(shape);
  wrapped.set(shape, points);
  return points;
}

const isPartly = (part: number) => part > 0 && part < 1;

/** Red is where you've been, green is where you'd like to go, and yellow is both. */
const inkFor = (isVisited: boolean, isWished: boolean) =>
  isVisited ? (isWished ? '#ff0' : '#f00') : '#0f0';

/** The part of a country we can see, or null when it's round the back. */
function outline(shapes: number[][], view: GlobeView, middle: number, radius: number) {
  const path = new Path2D();
  let isSeen = false;
  for (const shape of shapes) {
    const points = pointsOf(shape).map((point) => faceViewer(point, view));
    if (points.every(([, , towards]) => towards < 0)) continue;
    isSeen = true;
    points.forEach(([right, up, towards], index) => {
      // A corner round the back moves out to the rim, where the sea hides it.
      const stretch = towards < 0 ? 1.02 / (Math.hypot(right, up) || 1) : 1;
      const [x, y] = [middle + right * stretch * radius, middle - up * stretch * radius];
      if (index === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    });
    path.closePath();
  }
  return isSeen ? path : null;
}

/**
 * Fills in your countries on a hidden canvas, then answers which lists a pixel is on. The line
 * around each country is blue.
 */
export function findChosen(
  mask: CanvasRenderingContext2D,
  view: GlobeView,
  radius: number,
  countries: ChosenCountry[],
): (x: number, y: number) => number {
  const size = mask.canvas.width;
  const seen = countries.flatMap(({ shapes, visited, wishlist }) => {
    const path = visited || wishlist ? outline(shapes, view, size / 2, radius) : null;
    return path ? [{ path, visited, wishlist }] : [];
  });

  /** Paints on an empty canvas. The answer says which colours a pixel has most of. */
  const read = (paint: () => void) => {
    mask.clearRect(0, 0, size, size);
    paint();
    const { data } = mask.getImageData(0, 0, size, size);
    return (x: number, y: number) => {
      const at = (y * size + x) * 4;
      const has = (color: 0 | 1 | 2) => data[at + color] * data[at + 3] > HALF;
      return (has(0) ? VISITED : 0) + (has(1) ? WISHLIST : 0) + (has(2) ? LINE : 0);
    };
  };

  mask.globalCompositeOperation = 'lighter';
  mask.strokeStyle = '#00f';
  mask.lineWidth = 0.9;
  const allOf = read(() => {
    for (const { path, visited, wishlist } of seen) {
      mask.fillStyle = inkFor(visited > 0, wishlist > 0);
      mask.fill(path, 'evenodd');
      mask.stroke(path);
    }
  });
  // What you've just added fills in pixel by pixel. All of it started together.
  const added = seen.filter(({ visited, wishlist }) => isPartly(visited) || isPartly(wishlist));
  const part = added.flatMap(({ visited, wishlist }) => [visited, wishlist]).find(isPartly) ?? 1;
  const newOf =
    added.length > 0 &&
    read(() => {
      for (const { path, visited, wishlist } of added) {
        mask.fillStyle = inkFor(isPartly(visited), isPartly(wishlist));
        mask.fill(path, 'evenodd');
      }
    });
  mask.globalCompositeOperation = 'source-over';

  return (x, y) => {
    const all = allOf(x, y);
    const chosen = newOf && all && ditherAt(x, y) >= part ? all & ~newOf(x, y) : all;
    return chosen & (VISITED | WISHLIST) ? chosen : 0;
  };
}
