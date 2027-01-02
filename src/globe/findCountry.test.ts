import type { Borders } from '@/countries';
import file from '@/countries/borders.json';
import { PIXEL } from '@/theme';

import { frameFor } from './camera';
import { spotOn } from './drawPins';
import { findCountry, sizeOnScreen } from './findCountry';
import { toWorld } from './world';

const world = toWorld(file as unknown as Borders);
const whole = { longitude: 5, tilt: 30, radius: 90, x: 97, y: 150 };
const nothing = () => false;

const tap = (latitude: number, longitude: number, camera = whole, mine: string[] = []) =>
  findCountry(world, camera, spotOn(camera, camera, latitude, longitude), (code) =>
    mine.includes(code),
  );
/** The same spot, seen from straight above and closer. */
const above = (latitude: number, longitude: number) =>
  tap(latitude, longitude, { ...whole, longitude, tilt: latitude, radius: 900 });

test('a tap finds the country under it', () => {
  expect(above(48.9, 2.3)).toBe('FR');
  expect(above(-29.5, 28.3)).toBe('LS');
  expect(above(-26.2, 28)).toBe('ZA');
  expect(above(30, -40)).toBeNull();
});

test('countries on the date line are found from both sides', () => {
  expect(above(66, 178)).toBe('RU');
  expect(above(66, -172)).toBe('RU');
});

test('beside the globe there is nothing', () => {
  expect(findCountry(world, whole, { x: 2, y: 2 }, nothing)).toBeNull();
});

test('every small country has enough room around it for a finger', () => {
  const sizes = Object.entries(world.lands).map(([code, land]) => {
    const camera = { ...whole, ...frameFor(land.box, 50, 50), radius: 300 };
    if (sizeOnScreen(land, camera) >= 44) return 'large';
    const { x, y } = spotOn(camera, camera, ...land.at);
    const isMine = (other: string) => other === code;
    expect([code, findCountry(world, camera, { x, y: y + 2 }, isMine)]).toEqual([code, code]);
    return 'small';
  });
  expect(sizes.filter((size) => size === 'small').length).toBeGreaterThan(70);
});

test('a near miss still finds a small country of yours', () => {
  const malta = world.lands.MT;
  const spot = spotOn(whole, whole, ...malta.at);
  expect(sizeOnScreen(malta, whole)).toBeLessThan(5);
  const beside = { x: spot.x + 12 / PIXEL, y: spot.y + 12 / PIXEL };
  expect(findCountry(world, whole, beside, (code) => code === 'MT')).toBe('MT');
  // To anyone else it's a speck in the sea that isn't even drawn.
  expect(findCountry(world, whole, beside, nothing)).not.toBe('MT');
});

test('yours only wins a close call', () => {
  // On the border, and in the middle of the neighbour.
  expect(tap(39.5, -6.9, whole, ['PT'])).toBe('PT');
  expect(tap(40, -2, whole, ['PT'])).toBe('ES');
});
