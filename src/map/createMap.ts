import { getVersion, LngLatBounds, Map, Marker, setWorkerUrl } from 'maplibre-gl';
import type { GeoJSONSource } from 'maplibre-gl';

import { lightColors } from '@/theme';

import { MAP_STYLE_URL, START_VIEW } from './mapStyle';
import { trailBetween } from './trail';
import type { Coordinates, MapStop } from './types';

// MapLibre prepares tiles in a background worker, so the map stays smooth while
// you move it. The worker is a separate file, copied into `public/` on install.
// The version stops browsers from reusing an old copy after an update.
setWorkerUrl(`/maplibre-gl-worker.mjs?v=${getVersion()}`);

const TRAIL = 'trail';

// The map itself is always light for now, so its pins and trail are too.
const { text: ink, card: paper, accent: stampRed } = lightColors;

type Options = {
  /** The map opens with all of these in view. */
  stops: MapStop[];
  onTap: (location: Coordinates) => void;
  onReady: () => void;
  /** The map never appeared, so there's nothing to look at. */
  onFail: () => void;
};

/** What the rest of `src/map` can ask a map to do. */
export type MapHandle = {
  showStops: (stops: MapStop[]) => void;
  markSpot: (spot: Coordinates | null) => void;
  remove: () => void;
};

/** Draws a map inside an element. */
export function createMap(container: HTMLElement, options: Options): MapHandle {
  let map: Map;
  try {
    map = new Map({
      container,
      style: MAP_STYLE_URL,
      ...openingView(options.stops),
      // Always show the credit in full. The map data's licence asks for it.
      attributionControl: { compact: false },
      // North stays up, so nobody gets lost and we don't need a compass button.
      dragRotate: false,
      touchPitch: false,
    });
  } catch {
    // The browser can't draw maps at all, for example with WebGL turned off.
    options.onFail();
    return { showStops: () => {}, markSpot: () => {}, remove: () => {} };
  }
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();

  let pins: Marker[] = [];
  let spot: Marker | null = null;
  let trail = trailBetween(options.stops);

  // The trail is part of the map drawing, so it has to wait for the map's style.
  map.on('style.load', () => {
    map.addSource(TRAIL, { type: 'geojson', data: trail });
    const line = { type: 'line', source: TRAIL, layout: { 'line-join': 'round' } } as const;
    // A pale edge under the dashes keeps them readable over roads and water.
    map.addLayer({
      ...line,
      id: 'trail-edge',
      paint: { 'line-color': paper, 'line-width': 7, 'line-opacity': 0.8 },
    });
    map.addLayer({
      ...line,
      id: 'trail-dashes',
      paint: { 'line-color': ink, 'line-width': 3, 'line-dasharray': [2.5, 1.5] },
    });
  });

  map.on('click', (event) => {
    // The map repeats sideways, so bring the longitude back within -180 to 180.
    const { lat, lng } = event.lngLat.wrap();
    options.onTap({ latitude: lat, longitude: lng });
  });

  // One missing tile is fine. Failing before the map first appears is not.
  let isReady = false;
  map.on('load', () => {
    isReady = true;
    options.onReady();
  });
  map.on('error', (event) => {
    console.warn('Map problem:', event.error?.message);
    if (!isReady && !('sourceId' in event)) options.onFail();
  });

  const place = (element: HTMLElement, { latitude, longitude }: Coordinates) =>
    // Without subpixel positions, pins would snap to whole pixels and jiggle.
    new Marker({ element, subpixelPositioning: true }).setLngLat([longitude, latitude]).addTo(map);

  return {
    showStops(stops) {
      pins.forEach((pin) => pin.remove());
      pins = stops.map((stop, index) => place(stopPin(index + 1, stop.name), stop));
      trail = trailBetween(stops);
      map.getSource<GeoJSONSource>(TRAIL)?.setData(trail);
    },
    markSpot(location) {
      spot?.remove();
      spot = location && place(pinElement('spot-pin', 'Marked spot'), location);
    },
    remove: () => map.remove(),
  };
}

function openingView(stops: MapStop[]) {
  if (stops.length === 0) {
    const { longitude, latitude, zoom } = START_VIEW;
    return { center: [longitude, latitude] as [number, number], zoom };
  }
  const bounds = new LngLatBounds();
  stops.forEach((stop) => bounds.extend([stop.longitude, stop.latitude]));
  return { bounds, fitBoundsOptions: { padding: 56, maxZoom: 15 } };
}

function stopPin(number: number, name: string) {
  const pin = pinElement('stop-pin', `Stop ${number}: ${name}`);
  pin.textContent = String(number);
  pin.style.color = paper;
  pin.style.backgroundColor = stampRed;
  return pin;
}

function pinElement(className: string, label: string) {
  const pin = document.createElement('div');
  pin.className = `map-pin ${className}`;
  pin.style.borderColor = className === 'stop-pin' ? paper : ink;
  // VoiceOver reads this instead of just a number.
  pin.setAttribute('role', 'img');
  pin.setAttribute('aria-label', label);
  return pin;
}
