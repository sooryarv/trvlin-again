import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';

import { both, kind, notInTunnel } from './filters';
import { OPEN_FREE_MAP } from './mapStyle';

/**
 * A map that's only there to be read, never seen: land is red, parks green, water
 * blue and roads white. `pixelArt.ts` turns it into the small map. `line` is how wide
 * a road is, in points.
 */
export function groundStyle(line: number): StyleSpecification {
  const world = { source: 'world' } as const;
  const round = { 'line-cap': 'round', 'line-join': 'round' } as const;

  /** Smaller roads only appear up close. With all of them, a city would be one white patch. */
  const road = (id: string, minzoom: number, ...classes: string[]): LayerSpecification => ({
    ...world,
    id,
    type: 'line',
    'source-layer': 'transportation',
    minzoom,
    filter: both(kind(...classes), notInTunnel, ['!=', ['get', 'ramp'], 1]),
    layout: round,
    paint: { 'line-color': '#fff', 'line-width': line },
  });

  return {
    version: 8,
    sources: { world: { type: 'vector', url: `${OPEN_FREE_MAP}/planet` } },
    layers: [
      { id: 'land', type: 'background', paint: { 'background-color': '#f00' } },
      {
        ...world,
        id: 'parks',
        type: 'fill',
        'source-layer': 'landcover',
        filter: kind('grass', 'wood'),
        paint: { 'fill-color': '#0f0', 'fill-antialias': false },
      },
      {
        ...world,
        id: 'rivers',
        type: 'line',
        'source-layer': 'waterway',
        filter: both(kind('river'), notInTunnel),
        layout: round,
        paint: { 'line-color': '#00f', 'line-width': line },
      },
      {
        ...world,
        id: 'water',
        type: 'fill',
        'source-layer': 'water',
        filter: both(kind('ocean', 'river', 'lake'), notInTunnel),
        paint: { 'fill-color': '#00f', 'fill-antialias': false },
      },
      road('motorways', 4, 'motorway', 'trunk'),
      road('main-roads', 10.5, 'primary'),
      road('smaller-roads', 12.3, 'secondary', 'tertiary'),
    ],
  };
}
