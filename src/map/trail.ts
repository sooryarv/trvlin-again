import type { Feature, LineString } from 'geojson';

import type { Coordinates } from './types';

/** Whether a stop is where the trail ends. X marks that spot. */
export function isTrailEnd(index: number, stopCount: number): boolean {
  // With a single stop there's no trail yet, so nothing has ended.
  return stopCount > 1 && index === stopCount - 1;
}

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
