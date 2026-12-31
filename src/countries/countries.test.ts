import file from './borders.json';
import { COUNTRIES, findCountries } from './countries';
import type { Borders } from './loadBorders';

// The app loads this file later, which tests can't do.
const borders = file as unknown as Borders;

const names = (typed: string) => findCountries(typed).map(({ name }) => name);

test('every country has its own code, and a place on the globe', () => {
  const codes = COUNTRIES.map(({ code }) => code);
  expect(new Set(codes).size).toBe(197);
  expect(Object.keys(borders).sort()).toEqual([...codes].sort());
  for (const { at, shapes } of Object.values(borders)) {
    expect(Math.abs(at[0])).toBeLessThanOrEqual(90);
    expect(Math.abs(at[1])).toBeLessThanOrEqual(180);
    // Pairs, and at least a triangle.
    expect(shapes.every((shape) => shape.length % 2 === 0 && shape.length >= 6)).toBe(true);
  }
});

test('Crimea is part of Ukraine', () => {
  const { UA, RU } = borders;
  // Sevastopol: 33.5 east, and nothing else of either country is this far south there.
  const isThere = (shape: number[]) =>
    shape.some((lon, i) => i % 2 === 0 && lon > 32.5 && lon < 34.5 && shape[i + 1] < 45);
  expect([UA.shapes.some(isThere), RU.shapes.some(isThere)]).toEqual([true, false]);
});

test('a country is found by any of its words, with or without accents', () => {
  expect(names('zea')).toEqual(['New Zealand']);
  expect(names(' sao')).toEqual(['São Tomé and Príncipe']);
  expect(names('GUINEA')).toEqual([
    'Equatorial Guinea',
    'Guinea',
    'Guinea-Bissau',
    'Papua New Guinea',
  ]);
  expect(names('land')).toEqual([]);
  expect(names(' ')).toEqual([]);
});

test('other names work too, and come first when they fit exactly', () => {
  expect(names('scotland')).toEqual(['United Kingdom']);
  expect(names('uk')).toEqual(['United Kingdom', 'Ukraine']);
  expect(names('turkey')).toEqual(['Türkiye']);
  expect(names('greenland')).toEqual(['Denmark']);
});
