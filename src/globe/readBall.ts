import { ditherAt } from '@/theme';
import type { CountryList } from '@/trips';

import coastlines from './land.json';
import { isInView, noArea, reachOfView, toOutline, trace } from './outlines';
import type { Area, Ball, Outline } from './outlines';
import { isInside } from './sphere';
import type { Coastline, GlobeView } from './sphere';
import type { Land, World } from './world';

/** What a pixel is. It can be any of these together, and nothing at all is sea. */
export const LAND = 1;
export const VISITED = 2;
export const WISHLIST = 4;
/** The line around a country on your lists. */
export const LINE = 8;
/** The line around any country, which shows once you're close. */
export const BORDER = 16;
/** The country you picked. */
export const CHOSEN = 32;

/** A country, and how much of each list's look it has: 0 is not on that list, 1 is all of it. */
export type Listed = Record<CountryList, number> & { land: Land };

type Seen = {
  view: GlobeView;
  ball: Ball;
  /** Your countries. */
  listed: Listed[];
  /** Draws the land country by country, for when you're close. Null for only the coasts. */
  world: World | null;
  chosen: Land | null;
};

const COASTS = coastlines.map((coast: Coastline) => ({ coast, outline: toOutline(coast) }));

/** How much of a pixel has to be covered before it counts, from 0 to 255. */
const HALF = 127;
/** Countries get a little less, so small ones don't lose their edges. */
const ALMOST = 110;
/** How thick the line around a country is. */
const THIN = 0.9;

const isPartly = (part: number) => part > 0 && part < 1;

/** Red is where you've been, green is where you'd like to go, and yellow is both. */
const inkFor = (isVisited: boolean, isWished: boolean) =>
  isVisited ? (isWished ? '#ff0' : '#f00') : '#0f0';

/** Which of your lists a pixel has most of. A canvas keeps alpha, blue, green and red in there. */
function listsAt(color: number): number {
  const alpha = color >>> 24;
  const least = ALMOST * 255;
  return (
    ((color & 255) * alpha > least ? VISITED : 0) |
    (((color >> 8) & 255) * alpha > least ? WISHLIST : 0)
  );
}
const lineAt = (color: number) => ((color >> 16) & 255) * (color >>> 24) > ALMOST * 255;
const landAt = (color: number) => color >>> 24 > HALF;

/**
 * Draws the land and your countries on a hidden canvas in plain colours, and reads back what
 * each pixel is. This runs for every picture, so it looks at as few pixels as it can.
 */
export function readBall(
  mask: CanvasRenderingContext2D,
  pixels: Uint8Array,
  { view, ball, listed, world, chosen }: Seen,
) {
  const { width, height } = mask.canvas;
  const reach = reachOfView(ball, width, height);
  const isShown = (outline: Outline) => isInView(outline, view, reach);
  const whole: Area = {
    left: ball.x - ball.radius,
    top: ball.y - ball.radius,
    right: ball.x + ball.radius,
    bottom: ball.y + ball.radius,
  };
  pixels.fill(0);

  /** Paints on an empty canvas, then hands over every pixel in an area that got a colour. */
  function read(area: Area, paint: () => void, take: (pixel: number, color: number) => void) {
    // A line sticks out half its own width.
    const [left, top] = [area.left, area.top].map((side) => Math.max(0, Math.floor(side - 1)));
    const right = Math.min(width, Math.ceil(area.right + 1));
    const bottom = Math.min(height, Math.ceil(area.bottom + 1));
    if (right <= left || bottom <= top) return;
    mask.clearRect(0, 0, width, height);
    paint();
    const { data } = mask.getImageData(left, top, right - left, bottom - top);
    const colors = new Uint32Array(data.buffer);
    for (let y = top, at = 0; y < bottom; y++) {
      const end = y * width + right;
      for (let pixel = y * width + left; pixel < end; pixel++, at++) {
        const color = colors[at];
        if (color !== 0) take(pixel, color);
      }
    }
  }

  function pathOf({ outlines }: Land, area?: Area) {
    const path = new Path2D();
    let isSeen = false;
    for (const outline of outlines) {
      if (isShown(outline) && trace(outline, view, ball, path, area)) isSeen = true;
    }
    return isSeen ? path : null;
  }

  const around = noArea();
  const mine = listed.flatMap(({ land, visited, wishlist }) => {
    const path = visited || wishlist ? pathOf(land, around) : null;
    return path ? [{ land, path, visited, wishlist }] : [];
  });
  /** Your countries, each in the colour of its list. */
  function fillMine() {
    for (const { path, visited, wishlist } of mine) {
      mask.fillStyle = inkFor(visited > 0, wishlist > 0);
      mask.fill(path, 'evenodd');
    }
  }

  mask.fillStyle = '#000';
  mask.strokeStyle = '#00f';
  mask.lineWidth = THIN;
  if (world) {
    const isMine = new Set(mine.map(({ land }) => land));
    // Everything at once: what you haven't been to is black, and every line is blue.
    read(
      whole,
      () => {
        mask.beginPath();
        for (const outline of world.others) if (isShown(outline)) trace(outline, view, ball, mask);
        mask.fill();
        mask.beginPath();
        for (const land of Object.values(world.lands)) {
          if (isMine.has(land)) continue;
          for (const outline of land.outlines) {
            if (isShown(outline)) trace(outline, view, ball, mask);
          }
        }
        mask.fill();
        // Colours on top of each other add up from here.
        mask.globalCompositeOperation = 'lighter';
        mask.stroke();
        fillMine();
        for (const { path } of mine) mask.stroke(path);
        mask.globalCompositeOperation = 'source-over';
      },
      (pixel, color) => {
        if (!landAt(color)) return;
        pixels[pixel] = LAND | listsAt(color) | (lineAt(color) ? LINE | BORDER : 0);
      },
    );
  } else {
    read(
      whole,
      () => fillCoasts(mask, view, ball, isShown),
      (pixel, color) => {
        if (landAt(color)) pixels[pixel] = LAND;
      },
    );
    mask.globalCompositeOperation = 'lighter';
    read(
      around,
      () => {
        fillMine();
        for (const { path } of mine) mask.stroke(path);
      },
      (pixel, color) => {
        const lists = listsAt(color);
        if (lists && pixels[pixel]) pixels[pixel] |= lists | (lineAt(color) ? LINE : 0);
      },
    );
    mask.globalCompositeOperation = 'source-over';
  }

  // What you've just added fills in pixel by pixel. All of it started together.
  const added = mine.filter(({ visited, wishlist }) => isPartly(visited) || isPartly(wishlist));
  if (added.length > 0) {
    const part = added.flatMap(({ visited, wishlist }) => [visited, wishlist]).find(isPartly) ?? 1;
    read(
      around,
      () => {
        for (const { path, visited, wishlist } of added) {
          mask.fillStyle = inkFor(isPartly(visited), isPartly(wishlist));
          mask.fill(path, 'evenodd');
        }
      },
      (pixel, color) => {
        if (ditherAt(pixel % width, Math.floor(pixel / width)) < part) return;
        pixels[pixel] &= ~listsAt(color);
        if (!(pixels[pixel] & (VISITED | WISHLIST))) pixels[pixel] &= ~LINE;
      },
    );
  }

  if (!chosen) return;
  const spot = noArea();
  const path = pathOf(chosen, spot);
  if (!path) return;
  mask.fillStyle = '#000';
  read(
    spot,
    () => mask.fill(path, 'evenodd'),
    (pixel, color) => {
      if (landAt(color) && pixels[pixel]) pixels[pixel] |= CHOSEN;
    },
  );
}

/** All the land at once, for when the globe is small. */
function fillCoasts(
  mask: CanvasRenderingContext2D,
  view: GlobeView,
  ball: Ball,
  isShown: (outline: Outline) => boolean,
) {
  const farSide = [((((view.longitude + 360) % 360) + 360) % 360) - 180, -view.tilt] as const;
  for (const { coast, outline } of COASTS) {
    if (!isShown(outline)) continue;
    const path = new Path2D();
    if (!trace(outline, view, ball, path)) continue;
    // Land that covers the middle of the far side is on the outside of its outline.
    if (isInside(coast, ...farSide)) {
      path.moveTo(ball.x + ball.radius, ball.y);
      path.arc(ball.x, ball.y, ball.radius, 0, 2 * Math.PI);
    }
    mask.fill(path, 'evenodd');
  }
}
