import { toVector } from './sphere';
import type { Vector } from './sphere';

/** About how many dots fit along one turn of a radian, or 57 degrees. */
const DOTS = 28;

/** The dots of a trail over the ball, the shortest way from each place to the next. */
export function routeThrough(places: [latitude: number, longitude: number][]): Vector[] {
  const stops = places.map((place) => toVector(...place));
  const dots = stops.slice(1).flatMap((to, index) => {
    const from = stops[index];
    const angle = Math.acos(from[0] * to[0] + from[1] * to[1] + from[2] * to[2]);
    const steps = Math.max(1, Math.round(angle * DOTS));
    return Array.from({ length: steps }, (_, step): Vector => {
      const part = step / steps;
      const [a, b] = [(1 - part) * angle, part * angle].map((v) => Math.sin(v) / Math.sin(angle));
      return [from[0] * a + to[0] * b, from[1] * a + to[1] * b, from[2] * a + to[2] * b];
    });
  });
  return [...dots, ...stops.slice(-1)];
}
