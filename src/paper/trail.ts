import { PIXEL } from '@/theme';

/** Where something is on the page, in points from the page's top left. */
export type Box = { left: number; top: number; right: number; bottom: number };

/** What the trail has to know about a page to find its way down it. */
export type Page = {
  width: number;
  height: number;
  /** What the trail sets off from. Without it, the trail begins beside the title. */
  start: Box | null;
  /** Things the trail goes under, like the day cards. */
  cards: Box[];
  /** Things right on the paper that have to stay readable. */
  words: Box[];
};

/** One dash or X, in dots from the top left. In order, the way a pen would draw them. */
export type Step = { x: number; y: number; isCross?: boolean };

type Point = { x: number; y: number };
/** Where the trail is going: 1 is right, -1 is left and 0 is straight down. */
type Way = 1 | -1 | 0;
/** An open stretch from left to right, at one height. */
type Lane = { y: number; left: number; right: number };

/** Keeps the trail off the burnt edges. */
const EDGE = 20;
/** Space around words that the trail stays out of. */
const AROUND = { x: 6, y: 3 };
/** How long a dash and the gap after it are, in dots. */
const DASH = 5;
const GAP = 4;
/** An X needs this much open space around its middle, in points. */
const ROOM = 16;
/** How much space it takes to turn around at the side of the page. */
const TURN = 44;
/** How far above the next card the trail crosses a big space, beside the heading there. */
const ABOVE = 38;
/** How far above the end of the page the last X is, if there's room. */
const LAST = 56;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/**
 * Finds a way down the page: under every card, through the open space between them, and
 * around the words. There's an X in some of the bigger spaces, and one where it ends.
 */
export function layTrail(page: Page): Step[] {
  const curves: Point[][] = [];
  const crosses: { at: Point; after: number }[] = [];
  let pen: (Point & { way: Way }) | null = page.start && {
    x: (page.start.left + page.start.right) / 2,
    y: (page.start.top + page.start.bottom) / 2,
    way: 0,
  };

  function go(x: number, y: number, way: Way) {
    if (pen) {
      const down = y - pen.y;
      const first = { x: pen.x, y: pen.y + (pen.way ? 0 : down / 2) };
      const second = { x, y: y - (way ? 0 : down / 2) };
      if (pen.way * way < 0) {
        // Turning back: one wide bend that only just reaches the side of the page.
        const side = pen.way > 0 ? page.width - EDGE : EDGE;
        first.x = second.x = (side - (pen.x + x) / 8) / 0.75;
      } else {
        const bend = Math.max(Math.abs(x - pen.x) / 3, way && pen.way ? 0 : Math.abs(down) / 2);
        first.x += pen.way * bend;
        second.x -= way * bend;
      }
      curves.push([pen, first, second, { x, y }]);
    }
    pen = { x, y, way };
  }

  let bigSpaces = 0;
  for (const space of spacesBetween(page)) {
    const isBig = space.bottom - space.top > ROOM * 3;
    const hasCross = space.isLast || (isBig && bigSpaces++ % 2 === 0);
    const lane = findLane(space, page, hasCross);
    if (!lane) continue;

    // Words between here and there, like the key under the globe: go straight down past them.
    const passed: Box[] = page.words.filter(
      ({ top, bottom }) => top >= space.top - 1 && bottom <= lane.y,
    );
    if (pen && passed.length > 0) {
      const top = Math.min(...passed.map((box) => box.top)) - AROUND.y;
      const bottom = Math.max(...passed.map((box) => box.bottom)) + AROUND.y;
      const x: number = clearestColumn(passed, page.width, pen.x);
      go(x, top, 0);
      go(x, bottom, 0);
    }

    const { from, end, way } = crossLane(lane, pen, page.width, space.isLast, hasCross);
    if (from !== null) go(from, lane.y - (isBig || space.isLast ? 8 : 2), way);
    go(end, lane.y, way);
    if (hasCross) crosses.push({ at: { x: end, y: lane.y }, after: curves.length });
  }
  return toSteps(curves, crosses, page);
}

type Space = { top: number; bottom: number; isLast: boolean };

/** The open parts of the page: above the first card, between two, and below the last one. */
function spacesBetween({ height, start, cards }: Page): Space[] {
  const spaces: Space[] = [];
  let top = start?.bottom ?? 0;
  for (const card of [...cards].sort((a, b) => a.top - b.top)) {
    if (card.top > top) spaces.push({ top, bottom: card.top, isLast: false });
    top = Math.max(top, card.bottom);
  }
  return [...spaces, { top, bottom: height, isLast: true }];
}

/** The best height for crossing a space: a long open stretch, close to where it looks best. */
function findLane(space: Space, { width, words }: Page, hasCross: boolean): Lane | null {
  const half = hasCross ? ROOM : 4;
  const goal = space.isLast
    ? space.bottom - LAST
    : Math.max((space.top + space.bottom) / 2, space.bottom - ABOVE);
  let best: (Lane & { score: number }) | null = null;
  for (let y = space.top + half; y <= space.bottom - half; y += 2) {
    const level = { top: y - half, bottom: y + half };
    const inWay = words.filter((box) => box.bottom > level.top && box.top < level.bottom);
    let left = EDGE;
    for (const next of [...inWay].sort((a, b) => a.left - b.left).concat(atEdge(width))) {
      const right = Math.min(next.left - AROUND.x * 2, width - EDGE);
      const score = Math.min(right - left, width * 0.5) - Math.abs(y - goal);
      if (right - left >= ROOM * 5 && (!best || score > best.score)) {
        best = { y, left, right, score };
      }
      left = Math.max(left, next.right + AROUND.x * 2);
    }
  }
  return best;
}

/**
 * Where the trail comes into a lane, where it stops there, and which way that is. It goes left
 * and right in turns. When it comes from above it needs no `from`: it just bends into the lane.
 */
function crossLane(
  lane: Lane,
  pen: (Point & { way: Way }) | null,
  width: number,
  isLast: boolean,
  hasCross: boolean,
): { from: number | null; end: number; way: 1 | -1 } {
  const long = width * (hasCross ? 0.32 : 0.55);
  const isFromAbove = pen?.way === 0;
  let way: 1 | -1 = pen?.way === 1 ? -1 : 1;
  if (isFromAbove) way = pen.x > (lane.left + lane.right) / 2 ? -1 : 1;

  if (isLast) {
    // The last X goes in the middle of the page, or as close as it fits.
    const end = clamp(width / 2, lane.left + ROOM, lane.right - ROOM);
    if (isFromAbove) return { from: null, end, way };
    // Comes in from whichever side has the space for it.
    const [left, right] = [end - lane.left, lane.right - end];
    if (Math.min(left, right) < long) way = left > right ? 1 : -1;
    return { from: clamp(end - way * long, lane.left, lane.right), end, way };
  }

  // Starts a little way in, so there's space to turn around at the side.
  const inward = pen ? Math.min(TURN, (lane.right - lane.left) / 4) : 0;
  const side = way === 1 ? lane.left + inward : lane.right - inward;
  const from = isFromAbove ? pen.x : side;
  const end = clamp(from + way * long, lane.left, lane.right);
  return { from: isFromAbove ? null : from, end, way };
}

const atEdge = (width: number): Box => ({ left: width, right: width, top: 0, bottom: 0 });

/** Where to go straight down past some words, hiding as little of the trail as possible. */
function clearestColumn(words: Box[], width: number, from: number): number {
  let best = { x: from, cost: Infinity };
  for (let x = EDGE + 4; x <= width - EDGE - 4; x += 2) {
    const hidden = words
      .filter(({ left, right }) => x > left - AROUND.x - 2 && x < right + AROUND.x + 2)
      .reduce((sum, { top, bottom }) => sum + bottom - top, 0);
    const cost = hidden + Math.abs(x - from) / width;
    if (cost < best.cost) best = { x, cost };
  }
  return best.x;
}

/** Walks along the curves, and leaves a dot for every step that belongs to a dash. */
function toSteps(
  curves: Point[][],
  crosses: { at: Point; after: number }[],
  { width, words }: Page,
): Step[] {
  const steps: Step[] = [];
  let walked = 0;
  let last: Point | null = null;

  const isClear = ({ x, y }: Point) =>
    crosses.every(({ at }) => Math.hypot(at.x - x, at.y - y) > ROOM + 6) &&
    words.every(
      (box) =>
        x < box.left - AROUND.x ||
        x > box.right + AROUND.x ||
        y < box.top - AROUND.y ||
        y > box.bottom + AROUND.y,
    );

  curves.forEach((curve, index) => {
    const reach = curve
      .slice(1)
      .reduce((sum, { x, y }, i) => sum + Math.hypot(x - curve[i].x, y - curve[i].y), 0);
    const parts = Math.max(1, Math.ceil(reach / PIXEL) * 2);
    for (let part = 0; part <= parts; part++) {
      const spot = pointOn(curve, part / parts);
      spot.x = clamp(spot.x, EDGE - 2, width - EDGE + 2);
      if (last) walked += Math.hypot(spot.x - last.x, spot.y - last.y) / PIXEL;
      last = spot;
      const step = { x: Math.round(spot.x / PIXEL) - 1, y: Math.round(spot.y / PIXEL) - 1 };
      const before = steps.at(-1);
      if (step.x === before?.x && step.y === before.y) continue;
      if (walked % (DASH + GAP) < DASH && isClear(spot)) steps.push(step);
    }
    for (const { at, after } of crosses) {
      if (after !== index + 1) continue;
      steps.push({ x: Math.round(at.x / PIXEL), y: Math.round(at.y / PIXEL), isCross: true });
    }
  });
  return steps;
}

/** A point part of the way along a curve that's pulled towards its two middle points. */
function pointOn([a, b, c, d]: Point[], part: number): Point {
  const rest = 1 - part;
  const [first, second, third, fourth] = [
    rest ** 3,
    3 * rest ** 2 * part,
    3 * rest * part ** 2,
    part ** 3,
  ];
  return {
    x: a.x * first + b.x * second + c.x * third + d.x * fourth,
    y: a.y * first + b.y * second + c.y * third + d.y * fourth,
  };
}
