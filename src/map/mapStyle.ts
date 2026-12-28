import type { Feature, LineString } from 'geojson';
import type {
  ExpressionSpecification,
  FilterSpecification,
  LayerSpecification,
  StyleSpecification,
} from 'maplibre-gl';

import type { Colors, MapColors } from '@/theme';

/** The map's data and lettering: OpenFreeMap, which is free and needs no key. */
const OPEN_FREE_MAP = 'https://tiles.openfreemap.org';

/** Where the map opens until there are trips to show. */
export const START_VIEW = { longitude: -9.1393, latitude: 38.7223, zoom: 12 };

/** The name of the trail's data, so `createMap.ts` can update it. */
export const TRAIL = 'trail';

/** What a traveller looks for. Shops, bus stops and the like stay off the map. */
const SIGHTS = [
  'attraction',
  'castle',
  'garden',
  'monument',
  'museum',
  'park',
  'place_of_worship',
  'theatre',
  'zoo',
];

type Look = {
  colors: Colors;
  trail: Feature<LineString>;
  /** 1 is the normal text size. Larger numbers make every name on the map bigger. */
  textScale: number;
};

/**
 * Our own map: ink on parchment, or the same by lantern light. It's a plain
 * function with no map in it, so both versions share every line and one layer
 * list. Layers draw in order, from the ground up.
 */
export function mapStyle({ colors, trail, textScale }: Look): StyleSpecification {
  return {
    version: 8,
    glyphs: `${OPEN_FREE_MAP}/fonts/{fontstack}/{range}.pbf`,
    sources: {
      // This address also carries the map credit, which MapLibre shows for us.
      world: { type: 'vector', url: `${OPEN_FREE_MAP}/planet` },
      [TRAIL]: { type: 'geojson', data: trail },
    },
    layers: [
      ...ground(colors.map),
      ...roads(colors.map),
      ...trailLine(colors),
      // Last, so the trail never hides a name.
      ...names(colors.map, textScale),
    ],
  };
}

/** A size that grows as you zoom in. Give it pairs of zoom level and size. */
const byZoom = (...stops: (number | ExpressionSpecification)[]) =>
  ['interpolate', ['exponential', 1.5], ['zoom'], ...stops] as ExpressionSpecification;

/** Only features of these kinds, using the map data's own class names. */
const kind = (...classes: string[]): ExpressionSpecification => [
  'in',
  ['get', 'class'],
  ['literal', classes],
];
const both = (...filters: ExpressionSpecification[]) => ['all', ...filters] as FilterSpecification;

const notInTunnel: ExpressionSpecification = ['!=', ['get', 'brunnel'], 'tunnel'];
const round = { 'line-cap': 'round', 'line-join': 'round' } as const;

function ground(map: MapColors): LayerSpecification[] {
  const world = { source: 'world' } as const;
  return [
    { id: 'land', type: 'background', paint: { 'background-color': map.land } },
    {
      ...world,
      id: 'ground-cover',
      type: 'fill',
      'source-layer': 'landcover',
      filter: kind('grass', 'wood', 'wetland', 'sand', 'ice'),
      paint: {
        'fill-color': [
          'match',
          ['get', 'class'],
          'sand',
          map.sand,
          'ice',
          map.ice,
          map.park,
        ],
      },
    },
    {
      ...world,
      id: 'cemeteries',
      type: 'fill',
      'source-layer': 'landuse',
      filter: kind('cemetery'),
      paint: { 'fill-color': map.park },
    },
    {
      ...world,
      id: 'streams',
      type: 'line',
      'source-layer': 'waterway',
      filter: notInTunnel,
      layout: round,
      paint: { 'line-color': map.water, 'line-width': byZoom(8, 0.6, 14, 2.5, 18, 10) },
    },
    {
      ...world,
      id: 'water',
      type: 'fill',
      'source-layer': 'water',
      filter: notInTunnel,
      paint: { 'fill-color': map.water },
    },
    {
      // Soft ink along the shore, like an old chart.
      ...world,
      id: 'shore-shade',
      type: 'line',
      'source-layer': 'water',
      filter: both(kind('ocean', 'river'), notInTunnel),
      layout: round,
      paint: {
        'line-color': map.coast,
        'line-width': byZoom(4, 2, 10, 5, 14, 9),
        'line-blur': byZoom(4, 2, 10, 5, 14, 8),
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 11, 0.2, 14, 0.35],
      },
    },
    {
      ...world,
      id: 'shore',
      type: 'line',
      'source-layer': 'water',
      filter: both(kind('ocean', 'river'), notInTunnel),
      layout: round,
      paint: { 'line-color': map.coast, 'line-width': byZoom(4, 0.5, 11, 0.7, 15, 1.5) },
    },
    {
      // Stops before the zoom where the data starts to include fountains.
      ...world,
      id: 'lake-shore',
      type: 'line',
      'source-layer': 'water',
      maxzoom: 14,
      filter: both(kind('lake'), notInTunnel),
      layout: round,
      paint: { 'line-color': map.coast, 'line-width': byZoom(4, 0.5, 11, 0.7, 15, 1.5) },
    },
    {
      ...world,
      id: 'runways',
      type: 'line',
      'source-layer': 'aeroway',
      minzoom: 10,
      filter: kind('runway', 'taxiway'),
      paint: {
        'line-color': map.building,
        'line-width': [
          'interpolate',
          ['exponential', 2],
          ['zoom'],
          10,
          ['match', ['get', 'class'], 'runway', 1.5, 0.4],
          16,
          ['match', ['get', 'class'], 'runway', 60, 18],
        ],
      },
    },
    {
      ...world,
      id: 'buildings',
      type: 'fill',
      'source-layer': 'building',
      minzoom: 14,
      paint: {
        'fill-color': map.building,
        'fill-outline-color': map.roadEdge,
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, 1],
      },
    },
    {
      ...world,
      id: 'borders',
      type: 'line',
      'source-layer': 'boundary',
      filter: both(
        ['in', ['get', 'admin_level'], ['literal', [2, 4]]],
        ['!=', ['get', 'maritime'], 1],
      ),
      paint: {
        'line-color': map.coast,
        'line-width': ['match', ['get', 'admin_level'], 2, 1.4, 0.7],
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 2, 0.3, 5, 0.7],
        'line-dasharray': [5, 2, 1, 2],
      },
    },
  ];
}

function roads(map: MapColors): LayerSpecification[] {
  const road = {
    type: 'line',
    source: 'world',
    'source-layer': 'transportation',
    layout: round,
  } as const;
  // Tunnels are drawn faintly, because you can't see them from the street.
  const opacity: ExpressionSpecification = ['case', notInTunnel, 1, 0.35];

  const kinds = [
    {
      id: 'small-streets',
      filter: kind('service'),
      minzoom: 15,
      color: map.street,
      sizes: [15, 1.5, 18, 8],
    },
    {
      id: 'streets',
      filter: kind('minor'),
      minzoom: 12,
      color: map.street,
      sizes: [12, 0.6, 14, 2.5, 18, 18],
    },
    {
      id: 'main-roads',
      filter: kind('tertiary', 'secondary', 'primary'),
      minzoom: 9,
      color: map.mainRoad,
      sizes: [9, 0.8, 14, 4, 18, 24],
    },
    {
      id: 'motorways',
      filter: kind('trunk', 'motorway'),
      minzoom: 5,
      color: map.motorway,
      sizes: [5, 0.6, 10, 2, 14, 5, 18, 28],
    },
  ];

  return [
    {
      ...road,
      id: 'ferries',
      minzoom: 8,
      filter: kind('ferry'),
      layout: {},
      paint: { 'line-color': map.coast, 'line-opacity': 0.5, 'line-dasharray': [6, 4] },
    },
    {
      ...road,
      id: 'footpaths',
      minzoom: 14,
      filter: both(kind('path', 'pedestrian', 'track'), notInTunnel, [
        '==',
        ['geometry-type'],
        'LineString',
      ]),
      paint: {
        'line-color': map.roadEdge,
        'line-width': byZoom(14, 0.8, 18, 3),
        'line-dasharray': [1, 2],
      },
    },
    // Every edge goes under every road, so junctions join up cleanly.
    ...kinds.map(({ id, filter, minzoom, sizes }): LayerSpecification => ({
      ...road,
      id: `${id}-edge`,
      filter,
      minzoom: Math.max(minzoom, 11),
      paint: {
        'line-color': map.roadEdge,
        // The edge shows on both sides, and gets finer as the road does.
        'line-width': byZoom(...sizes.map((size, i) => (i % 2 ? size + Math.min(2, size) : size))),
        'line-opacity': opacity,
      },
    })),
    ...kinds.map(({ id, filter, minzoom, sizes, color }): LayerSpecification => ({
      ...road,
      id,
      filter,
      minzoom,
      paint: { 'line-color': color, 'line-width': byZoom(...sizes), 'line-opacity': opacity },
    })),
    {
      ...road,
      id: 'railways',
      minzoom: 11,
      filter: both(kind('rail'), notInTunnel),
      paint: { 'line-color': map.coast, 'line-width': byZoom(11, 0.6, 18, 2), 'line-opacity': 0.7 },
    },
    {
      ...road,
      id: 'railway-ties',
      minzoom: 14,
      filter: both(kind('rail'), notInTunnel),
      layout: {},
      paint: {
        'line-color': map.coast,
        'line-width': byZoom(14, 3, 18, 8),
        'line-dasharray': [0.25, 3],
        'line-opacity': 0.7,
      },
    },
  ];
}

function names(map: MapColors, textScale: number): LayerSpecification[] {
  const size = (...stops: number[]) =>
    [
      'interpolate',
      ['linear'],
      ['zoom'],
      ...stops.map((stop, i) => (i % 2 ? stop * textScale : stop)),
    ] as ExpressionSpecification;

  // English where there is one. Places that use another alphabet get both names,
  // so the map also matches the signs you'll see.
  const name = (separator: string): ExpressionSpecification => [
    'case',
    ['has', 'name:nonlatin'],
    ['concat', ['get', 'name:latin'], separator, ['get', 'name:nonlatin']],
    ['coalesce', ['get', 'name_en'], ['get', 'name']],
  ];

  const text = { type: 'symbol', source: 'world' } as const;
  const paint = {
    'text-color': map.label,
    'text-halo-color': map.land,
    'text-halo-width': 1.6,
  };
  const along = {
    'symbol-placement': 'line',
    'text-field': name(' '),
    'text-rotation-alignment': 'map',
  } as const;
  const spot = { 'text-field': name('\n'), 'text-max-width': 8 } as const;
  const rank: ExpressionSpecification = ['get', 'rank'];
  const importantFirst = { 'symbol-sort-key': rank };

  // When two names want the same space, the one further down this list wins.
  return [
    {
      ...text,
      id: 'landmark-names',
      'source-layer': 'poi',
      minzoom: 15,
      filter: kind(...SIGHTS),
      layout: {
        ...spot,
        ...importantFirst,
        'text-font': ['Noto Sans Italic'],
        'text-size': size(15, 12, 18, 14),
      },
      paint,
    },
    {
      ...text,
      id: 'street-names',
      'source-layer': 'transportation_name',
      minzoom: 15,
      filter: kind('minor', 'service', 'path', 'pedestrian', 'track'),
      layout: { ...along, 'text-font': ['Noto Sans Regular'], 'text-size': size(15, 12, 18, 15) },
      paint: { ...paint, 'text-halo-color': map.street },
    },
    {
      ...text,
      id: 'main-road-names',
      'source-layer': 'transportation_name',
      minzoom: 13,
      filter: kind('tertiary', 'secondary', 'primary', 'trunk', 'motorway'),
      layout: { ...along, 'text-font': ['Noto Sans Regular'], 'text-size': size(13, 12, 18, 16) },
      paint: { ...paint, 'text-halo-color': map.mainRoad },
    },
    {
      ...text,
      id: 'river-names',
      'source-layer': 'waterway',
      minzoom: 12,
      layout: { ...along, 'text-font': ['Noto Sans Italic'], 'text-size': size(12, 12, 18, 15) },
      paint: { ...paint, 'text-color': map.waterLabel, 'text-halo-color': map.water },
    },
    {
      ...text,
      id: 'water-names',
      'source-layer': 'water_name',
      // Lakes stop before the zoom where the data starts to include fountains.
      filter: both(
        ['==', ['geometry-type'], 'Point'],
        ['any', ['!', kind('lake')], ['<', ['zoom'], 14]],
      ),
      layout: {
        ...spot,
        'text-font': ['Noto Sans Italic'],
        'text-size': size(2, 12, 14, 15),
        'text-letter-spacing': 0.1,
      },
      paint: { ...paint, 'text-color': map.waterLabel, 'text-halo-color': map.water },
    },
    {
      ...text,
      id: 'station-names',
      'source-layer': 'poi',
      minzoom: 14,
      // Every tram stop would crowd out the sights.
      filter: both(kind('railway', 'ferry_terminal'), ['!=', ['get', 'subclass'], 'tram_stop']),
      layout: {
        ...spot,
        ...importantFirst,
        'text-font': ['Noto Sans Bold'],
        'text-size': size(14, 12, 18, 14),
      },
      paint,
    },
    {
      ...text,
      id: 'neighbourhood-names',
      'source-layer': 'place',
      minzoom: 11,
      maxzoom: 16,
      filter: kind('suburb', 'quarter', 'neighbourhood', 'hamlet', 'island'),
      layout: {
        ...spot,
        ...importantFirst,
        'text-font': ['Noto Sans Italic'],
        'text-size': size(11, 12, 15, 16),
        'text-letter-spacing': 0.05,
      },
      paint,
    },
    {
      ...text,
      id: 'town-names',
      'source-layer': 'place',
      minzoom: 8,
      maxzoom: 15,
      filter: kind('town', 'village'),
      layout: {
        ...spot,
        ...importantFirst,
        'text-font': ['Noto Sans Regular'],
        'text-size': size(8, 12, 14, 17),
      },
      paint,
    },
    {
      ...text,
      id: 'city-names',
      'source-layer': 'place',
      minzoom: 4,
      maxzoom: 14,
      filter: kind('city'),
      layout: {
        ...spot,
        ...importantFirst,
        'text-font': ['Noto Sans Bold'],
        'text-size': size(4, 12, 12, 22),
      },
      paint,
    },
    {
      ...text,
      id: 'country-names',
      'source-layer': 'place',
      maxzoom: 8,
      filter: kind('country'),
      layout: {
        ...spot,
        ...importantFirst,
        'text-font': ['Noto Sans Bold'],
        'text-size': size(1, 12, 6, 18),
        'text-letter-spacing': 0.1,
      },
      paint,
    },
  ];
}

function trailLine(colors: Colors): LayerSpecification[] {
  const line = { type: 'line', source: TRAIL, layout: { 'line-join': 'round' } } as const;
  return [
    {
      // A plain edge under the dashes keeps them readable over roads and water.
      ...line,
      id: 'trail-edge',
      paint: { 'line-color': colors.card, 'line-width': 7, 'line-opacity': 0.8 },
    },
    {
      ...line,
      id: 'trail-dashes',
      paint: { 'line-color': colors.text, 'line-width': 3, 'line-dasharray': [2.5, 1.5] },
    },
  ];
}
