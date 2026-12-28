import { darkColors, lightColors } from '@/theme';

import { mapStyle, TRAIL } from './mapStyle';
import { trailBetween } from './trail';

const trail = trailBetween([]);
const day = mapStyle({ colors: lightColors, trail, textScale: 1 });
const night = mapStyle({ colors: darkColors, trail, textScale: 1 });

test('every layer has its own name and uses data we load', () => {
  const ids = day.layers.map((layer) => layer.id);
  expect(new Set(ids).size).toBe(ids.length);
  const sources = day.layers.flatMap((layer) => ('source' in layer ? [layer.source] : []));
  expect(new Set(sources)).toEqual(new Set(Object.keys(day.sources)));
});

// MapLibre only repaints what differs, so the switch is instant and downloads nothing.
test('the night map is the day map in other colours', () => {
  const withoutPaint = (style: typeof day) => style.layers.map((layer) => ({ ...layer, paint: {} }));
  expect(withoutPaint(night)).toEqual(withoutPaint(day));
  expect(night.sources).toEqual(day.sources);
  expect(night.layers).not.toEqual(day.layers);
});

test('the trail covers the roads but never a name', () => {
  const order = (matches: (layer: (typeof day.layers)[number]) => boolean) =>
    day.layers.flatMap((layer, index) => (matches(layer) ? [index] : []));
  const trailLayers = order((layer) => 'source' in layer && layer.source === TRAIL);
  const nameLayers = order((layer) => layer.type === 'symbol');
  const lastRoad = Math.max(...order((layer) => layer.type === 'line' && layer.source !== TRAIL));
  expect(Math.min(...trailLayers)).toBeGreaterThan(lastRoad);
  expect(Math.max(...trailLayers)).toBeLessThan(Math.min(...nameLayers));
});
