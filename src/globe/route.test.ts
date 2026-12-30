import { routeThrough } from './route';
import { toVector } from './sphere';
import type { Vector } from './sphere';

const away = (a: Vector, b: Vector) => Math.hypot(...a.map((v, axis) => v - b[axis]));
const lisbon: [number, number] = [38.7, -9.1];
const istanbul: [number, number] = [41, 29];
const kyoto: [number, number] = [35, 135.8];

test('the route starts, turns and ends at its places', () => {
  const route = routeThrough([lisbon, istanbul, kyoto]);
  expect(away(route[0], toVector(...lisbon))).toBeCloseTo(0);
  expect(away(route.at(-1)!, toVector(...kyoto))).toBeCloseTo(0);
  expect(Math.min(...route.map((dot) => away(dot, toVector(...istanbul))))).toBeCloseTo(0);
});

test('its dots stay on the ball and are evenly spaced', () => {
  const route = routeThrough([lisbon, kyoto]);
  route.forEach((dot) => expect(Math.hypot(...dot)).toBeCloseTo(1));
  const gaps = route.slice(1).map((dot, index) => away(dot, route[index]));
  expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(0.001);
});
