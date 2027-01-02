import { dipBetween, flyBetween, frameFor, slide, zoomAt } from './camera';
import { faceViewer, toVector } from './sphere';

const start = { longitude: -9, tilt: 20, radius: 90, x: 97, y: 150 };

/** Where a place is on the screen. */
function onScreen(camera: typeof start, latitude: number, longitude: number) {
  const [right, up] = faceViewer(toVector(latitude, longitude), camera);
  return [camera.x + right * camera.radius, camera.y - up * camera.radius];
}

test('the ground goes along with a finger', () => {
  const close = { ...start, radius: 900 };
  const moved = slide(close, 12, -7);
  const [x, y] = onScreen(moved, close.tilt, close.longitude);
  expect(x).toBeCloseTo(close.x + 12, 0);
  expect(y).toBeCloseTo(close.y - 7, 0);
});

test('it never leans past the poles, and longitude stays a longitude', () => {
  expect(slide(start, 0, 9000).tilt).toBe(80);
  expect(slide(start, 0, -9000).tilt).toBe(-80);
  const around = slide({ ...start, longitude: 179 }, -20, 0);
  expect(around.longitude).toBeLessThan(0);
});

test('zooming keeps what is between your fingers there', () => {
  const [x, y] = onScreen(start, 41.9, 12.5);
  const closer = zoomAt(start, 400, x, y);
  const [nowX, nowY] = onScreen(closer, 41.9, 12.5);
  // A globe isn't flat, so this can be off by a little.
  expect(Math.hypot(nowX - x, nowY - y)).toBeLessThan(12);
  expect(zoomAt(start, 400, 0, 0)).toEqual({ ...start, radius: 400 });
});

test('a flight starts where you are and ends where you asked', () => {
  const end = { longitude: 139, tilt: 36, radius: 800, x: 97, y: 140 };
  const same = (a: typeof start, b: typeof start) =>
    (Object.keys(a) as (keyof typeof start)[]).forEach((key) =>
      expect(a[key]).toBeCloseTo(b[key], 6),
    );
  same(flyBetween(start, end, 0, 0.5), start);
  same(flyBetween(start, end, 1, 0.5), end);
  // The short way round, over the date line.
  const over = flyBetween({ ...start, longitude: 170 }, { ...start, longitude: -170 }, 0.5, 0);
  expect(Math.abs(over.longitude)).toBe(180);
});

test('a country comes closer all the way, and never leaves the screen', () => {
  const end = { longitude: 12.5, tilt: 42, radius: 1500, x: 97, y: 150 };
  let last = Infinity;
  for (let part = 0; part <= 1; part += 0.05) {
    const [x, y] = onScreen(flyBetween(start, end, part, 0), 42, 12.5);
    const away = Math.hypot(x - 97, y - 150);
    expect(away).toBeLessThanOrEqual(last + 0.5);
    last = away;
  }
});

test('only a long flight pulls back on the way', () => {
  const close = { ...start, radius: 900 };
  expect(dipBetween(close, { ...close, longitude: -4 }, 195)).toBe(0);
  const far = dipBetween(close, { ...close, longitude: 139 }, 195);
  expect(far).toBeGreaterThan(0.3);
  expect(far).toBeLessThanOrEqual(0.75);
});

test('a country fits the screen, also across the date line', () => {
  const fiji = frameFor([176, -19, 183, -16], 160, 200);
  expect(fiji.longitude).toBeCloseTo(179.5);
  const wide = (Math.cos((17.5 * Math.PI) / 180) * 7 * fiji.radius * Math.PI) / 180;
  expect(wide).toBeCloseTo(160);
});

test('a tiny country keeps some of the world around it', () => {
  const malta = frameFor([14.2, 35.8, 14.6, 36.1], 160, 200);
  expect((malta.radius * Math.PI) / 180).toBeCloseTo(160 / 6);
});
