import { faceViewer, wrapAround } from './sphere';
import type { Coastline, GlobeView, Vector } from './sphere';

/** Where a globe is on its canvas, and how big. All in our big pixels. */
export type Ball = { x: number; y: number; radius: number };

/** A coast or a border, ready to draw on a turning ball. */
export type Outline = {
  /** Every corner on the ball: x, y, z, then the next one. */
  points: Float32Array;
  /** Everything in it is within `reach` of this spot, as an angle. */
  middle: Vector;
  reach: number;
};

/** Works out what stays the same however the globe turns. */
export function toOutline(shape: Coastline): Outline {
  const corners = wrapAround(shape);
  const sum = corners.reduce(([x, y, z], [a, b, c]) => [x + a, y + b, z + c] as const, [
    0, 0, 0,
  ] as Vector);
  const length = Math.hypot(...sum) || 1;
  const middle: Vector = [sum[0] / length, sum[1] / length, sum[2] / length];
  const nearness = corners.map(([x, y, z]) => x * middle[0] + y * middle[1] + z * middle[2]);
  return {
    points: new Float32Array(corners.flat()),
    middle,
    reach: angleOf(nearness.reduce((least, near) => Math.min(least, near), 1)),
  };
}

const angleOf = (cosine: number) => Math.acos(Math.max(-1, Math.min(1, cosine)));

/** How far from the middle of the view the canvas still shows the ball, as an angle. */
export function reachOfView({ x, y, radius }: Ball, width: number, height: number): number {
  const furthest = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) / radius;
  return furthest >= 1 ? Math.PI / 2 : Math.asin(furthest);
}

/** Whether any of it could be in view. */
export function isInView({ middle, reach }: Outline, view: GlobeView, seen: number): boolean {
  return angleOf(faceViewer(middle, view)[2]) - reach < seen;
}

/** A part of the canvas. */
export type Area = { left: number; top: number; right: number; bottom: number };

export const noArea = (): Area => ({
  left: Infinity,
  top: Infinity,
  right: -Infinity,
  bottom: -Infinity,
});

/** Corners facing the viewer. One long list that's used again, because this runs for every picture. */
let facing = new Float32Array(3000);

/**
 * Adds the part of an outline that's on our side to a path. Where it goes round the back, it
 * follows the rim until it comes out again. Answers whether there was anything to see, and makes
 * `area` large enough for it.
 */
export function trace(
  { points }: Outline,
  { longitude, tilt }: GlobeView,
  { x: middleX, y: middleY, radius }: Ball,
  path: CanvasPath,
  area?: Area,
): boolean {
  const [lon, lean] = [(longitude * Math.PI) / 180, (tilt * Math.PI) / 180];
  const [cosLon, sinLon, cosLean, sinLean] = [
    Math.cos(lon),
    Math.sin(lon),
    Math.cos(lean),
    Math.sin(lean),
  ];
  const { length } = points;
  if (facing.length < length) facing = new Float32Array(length);
  let start = -1;
  // The same sums as `faceViewer`, without making a new list for every corner.
  for (let i = 0; i < length; i += 3) {
    const forward = points[i] * cosLon + points[i + 1] * sinLon;
    const towards = points[i + 2] * sinLean + forward * cosLean;
    facing[i] = points[i + 1] * cosLon - points[i] * sinLon;
    facing[i + 1] = points[i + 2] * cosLean - forward * sinLean;
    facing[i + 2] = towards;
    if (start < 0 && towards >= 0) start = i;
  }
  if (start < 0) return false;

  path.moveTo(middleX + facing[start] * radius, middleY - facing[start + 1] * radius);
  let rimAngle: number | null = null;
  for (let step = 3; step <= length; step += 3) {
    const i = (start + step) % length;
    const [right, up] = [facing[i], facing[i + 1]];
    if (facing[i + 2] >= 0) {
      path.lineTo(middleX + right * radius, middleY - up * radius);
      rimAngle = null;
      continue;
    }
    const angle = Math.atan2(-up, right);
    if (rimAngle === null) {
      path.lineTo(middleX + Math.cos(angle) * radius, middleY + Math.sin(angle) * radius);
    } else {
      const turn = angle - rimAngle;
      const by = turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI));
      path.arc(middleX, middleY, radius, rimAngle, rimAngle + by, by < 0);
    }
    rimAngle = angle;
  }
  path.closePath();
  if (area) widen(area, length, middleX, middleY, radius);
  return true;
}

/** Makes an area large enough for the corners that were traced last. */
function widen(area: Area, length: number, middleX: number, middleY: number, radius: number) {
  let [west, south, east, north] = [1, 1, -1, -1];
  for (let i = 0; i < length; i += 3) {
    // The part along the rim can stick out further than any corner.
    if (facing[i + 2] < 0) {
      [west, south, east, north] = [-1, -1, 1, 1];
      break;
    }
    west = Math.min(west, facing[i]);
    east = Math.max(east, facing[i]);
    south = Math.min(south, facing[i + 1]);
    north = Math.max(north, facing[i + 1]);
  }
  area.left = Math.min(area.left, middleX + west * radius);
  area.right = Math.max(area.right, middleX + east * radius);
  area.top = Math.min(area.top, middleY - north * radius);
  area.bottom = Math.max(area.bottom, middleY - south * radius);
}
