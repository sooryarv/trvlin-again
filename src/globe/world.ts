import type { Borders } from '@/countries';

import { toOutline } from './outlines';
import type { Outline } from './outlines';
import { RADIANS } from './sphere';
import type { Coastline } from './sphere';

/** The part of a country you'd want in view: west, south, east and north. East can go past 180. */
export type Box = [west: number, south: number, east: number, north: number];

export type Land = {
  /** Its middle: latitude, longitude. */
  at: [number, number];
  /** Its outlines. They go on past 180 where they cross the date line. */
  shapes: Coastline[];
  outlines: Outline[];
  /** How much ground it covers, in square degrees at the equator. */
  area: number;
  /** Its main part and what's near that, without faraway islands. */
  box: Box;
};

/** Every country, ready to draw. */
export type World = {
  lands: Record<string, Land>;
  /** Land that's in no country on our list, like Greenland and Antarctica. */
  others: Outline[];
};

const worlds = new WeakMap<Borders, World>();

/** Gets the borders ready. That takes a moment, so it's only done once. */
export function toWorld(borders: Borders): World {
  const known = worlds.get(borders);
  if (known) return known;
  const lands = Object.entries(borders.countries).map(([code, { at, shapes }]): [string, Land] => {
    const parts = shapes.map(toPart);
    const area = parts.reduce((sum, part) => sum + part.area, 0);
    const land = { at, shapes: parts.map(({ shape }) => shape), area, box: mainBox(at, parts) };
    return [code, { ...land, outlines: shapes.map(toOutline) }];
  });
  const world = { lands: Object.fromEntries(lands), others: borders.others.map(toOutline) };
  worlds.set(borders, world);
  return world;
}

type Part = { shape: number[]; box: Box; area: number };

function toPart(shape: Coastline): Part {
  let [lon, twice] = [shape[0], 0];
  const box: Box = [lon, shape[1], lon, shape[1]];
  const whole: number[] = [];
  for (let i = 0; i < shape.length; i += 2) {
    const next = (i + 2) % shape.length;
    const lat = shape[i + 1];
    // Each corner follows from the one before, so nothing is torn apart at the date line.
    const step = shape[next] - shape[i];
    const nextLon = lon + step - 360 * Math.round(step / 360);
    whole.push(lon, lat);
    twice += lon * shape[next + 1] - nextLon * lat;
    box[0] = Math.min(box[0], lon);
    box[1] = Math.min(box[1], lat);
    box[2] = Math.max(box[2], lon);
    box[3] = Math.max(box[3], lat);
    lon = nextLon;
  }
  return { shape: whole, box, area: (Math.abs(twice) / 2) * Math.cos(((box[1] + box[3]) / 2) * RADIANS) };
}

const middleOf = ([west, south, east, north]: Box) => [(west + east) / 2, (south + north) / 2];

/** What a country without a shape gets, in degrees each way. */
const SPECK = 0.3;

function mainBox([latitude, longitude]: Land['at'], parts: Part[]): Box {
  if (parts.length === 0) {
    return [longitude - SPECK, latitude - SPECK, longitude + SPECK, latitude + SPECK];
  }
  const main = parts.reduce((most, part) => (part.area > most.area ? part : most)).box;
  const [x, y] = middleOf(main);
  const room = Math.hypot(main[2] - main[0], main[3] - main[1]) * 0.8;
  const near = parts
    .map(({ box }) => box)
    .filter((box) => Math.hypot(middleOf(box)[0] - x, middleOf(box)[1] - y) <= room);
  return [
    Math.min(...near.map((box) => box[0])),
    Math.min(...near.map((box) => box[1])),
    Math.max(...near.map((box) => box[2])),
    Math.max(...near.map((box) => box[3])),
  ];
}
