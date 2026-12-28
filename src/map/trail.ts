import type { Feature, LineString } from 'geojson';

import type { Coordinates } from './types';

/**
 * The trail as straight lines from stop to stop, not walking directions.
 * Map data puts longitude first, the opposite of how people say it, so this
 * is the one place that swaps them for the trail.
 */
export function trailBetween(stops: Coordinates[]): Feature<LineString> {
  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'LineString',
      // A line needs two ends, so a single stop has no trail.
      coordinates: stops.length < 2 ? [] : stops.map((stop) => [stop.longitude, stop.latitude]),
    },
  };
}
