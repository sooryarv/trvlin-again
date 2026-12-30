import type { Border } from '@/countries';
import { ditherAt } from '@/theme';
import type { CountryList } from '@/trips';

import { faceViewer, wrapAround } from './sphere';
import type { GlobeView, Vector } from './sphere';

/** A country on one of your lists, and how much of it is coloured in, from 0 to 1. */
export type ChosenCountry = Border & { list: CountryList; part: number };

/** What `findChosen` says about a pixel. One on the line between two countries has both. */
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
 * Fills in your countries on a hidden canvas, then answers which list a pixel is on: red is
 * where you've been, green is where you'd like to go, and blue is the line around each.
 */
export function findChosen(
  mask: CanvasRenderingContext2D,
  view: GlobeView,
  radius: number,
  countries: ChosenCountry[],
): (x: number, y: number) => number {
  const size = mask.canvas.width;
  const seen = countries.flatMap((country) => {
    const path = outline(country.shapes, view, size / 2, radius);
    return path ? [{ path, ...country }] : [];
  });

  /** Paints on an empty canvas. The answer tells whether a pixel has most of one colour. */
  const read = (paint: () => void) => {
    mask.clearRect(0, 0, size, size);
    paint();
    const { data } = mask.getImageData(0, 0, size, size);
    return (color: 0 | 1 | 2, x: number, y: number) => {
      const at = (y * size + x) * 4;
      return data[at + color] * data[at + 3] > HALF;
    };
  };

  mask.globalCompositeOperation = 'lighter';
  mask.strokeStyle = '#00f';
  mask.lineWidth = 0.9;
  const has = read(() => {
    for (const { path, list } of seen) {
      mask.fillStyle = list === 'visited' ? '#f00' : '#0f0';
      mask.fill(path, 'evenodd');
      mask.stroke(path);
    }
  });
  // A country you've just added fills in pixel by pixel. They all started together.
  const added = seen.filter(({ part }) => part < 1);
  const isAdded =
    added.length > 0 &&
    read(() => {
      mask.fillStyle = '#f00';
      for (const { path } of added) mask.fill(path, 'evenodd');
    });
  mask.globalCompositeOperation = 'source-over';

  return (x, y) => {
    const list = has(0, x, y) ? VISITED : has(1, x, y) ? WISHLIST : 0;
    if (!list || (isAdded && isAdded(0, x, y) && ditherAt(x, y) >= added[0].part)) return 0;
    return has(2, x, y) ? list + LINE : list;
  };
}
