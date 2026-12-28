/** A point on a ball with a radius of 1. */
export type Vector = readonly [number, number, number];

/** Where the globe faces: the longitude in the middle, and how far it leans north. */
export type GlobeView = { longitude: number; tilt: number };

const RADIANS = Math.PI / 180;

export function toVector(latitude: number, longitude: number): Vector {
  const [lat, lon] = [latitude * RADIANS, longitude * RADIANS];
  return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
}

/**
 * Turns the ball to face the viewer. The answer is how far right, up and
 * towards us a point is. A negative last number means it's round the back.
 */
export function faceViewer(point: Vector, { longitude, tilt }: GlobeView): Vector {
  const [lon, lean] = [longitude * RADIANS, tilt * RADIANS];
  const forward = point[0] * Math.cos(lon) + point[1] * Math.sin(lon);
  return [
    point[1] * Math.cos(lon) - point[0] * Math.sin(lon),
    point[2] * Math.cos(lean) - forward * Math.sin(lean),
    point[2] * Math.sin(lean) + forward * Math.cos(lean),
  ];
}

/** The shortest way to turn from one longitude to another, from -180 to 180. */
export function turnBetween(from: number, to: number): number {
  return ((((to - from + 180) % 360) + 360) % 360) - 180;
}

/** A coastline as longitude, latitude, longitude, latitude and so on. */
export type Coastline = readonly number[];

/** Whether a place is inside a coastline, by counting how many edges are to its east. */
export function isInside(coast: Coastline, longitude: number, latitude: number): boolean {
  let inside = false;
  for (let i = 0, j = coast.length - 2; i < coast.length; j = i, i += 2) {
    const [lon1, lat1, lon2, lat2] = [coast[i], coast[i + 1], coast[j], coast[j + 1]];
    if (lat1 > latitude === lat2 > latitude) continue;
    if (longitude < ((lon2 - lon1) * (latitude - lat1)) / (lat2 - lat1) + lon1) inside = !inside;
  }
  return inside;
}

/** Longest step along a coastline, so long straight edges still bend with the ball. */
const MAX_STEP = 0.06;

/** A coastline as points on the ball. */
export function wrapAround(coast: Coastline): Vector[] {
  const points: Vector[] = [];
  for (let i = 0; i < coast.length; i += 2) {
    const next = (i + 2) % coast.length;
    const from = toVector(coast[i + 1], coast[i]);
    const to = toVector(coast[next + 1], coast[next]);
    const steps = Math.ceil(Math.hypot(...from.map((v, axis) => v - to[axis])) / MAX_STEP) || 1;
    for (let step = 0; step < steps; step++) {
      const [x, y, z] = from.map((v, axis) => v + ((to[axis] - v) * step) / steps);
      const length = Math.hypot(x, y, z) || 1;
      points.push([x / length, y / length, z / length]);
    }
  }
  return points;
}
