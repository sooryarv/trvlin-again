import { getVersion, LngLatBounds, Map, Marker, setWorkerUrl } from 'maplibre-gl';
import type { GeoJSONSource } from 'maplibre-gl';

import type { Colors } from '@/theme';

import { mapStyle, START_VIEW, TRAIL } from './mapStyle';
import { trailBetween } from './trail';
import type { Coordinates, MapStop } from './types';

// MapLibre prepares tiles in a background worker, so the map stays smooth while
// you move it. The worker is a separate file, copied into `public/` on install.
// The version stops browsers from reusing an old copy after an update.
setWorkerUrl(`/maplibre-gl-worker.mjs?v=${getVersion()}`);

type Options = {
  /** The map opens with all of these in view. */
  stops: MapStop[];
  colors: Colors;
  /** 1 is the normal text size. */
  textScale: number;
  isTrail: boolean;
  onChoose: (stop: MapStop) => void;
  onReady: () => void;
  /** The map never appeared, so there's nothing to look at. */
  onFail: () => void;
};

/** What the rest of `src/map` can ask a map to do. */
export type MapHandle = {
  showStops: (stops: MapStop[], isTrail: boolean) => void;
  /** Switches between the day and night maps, without moving the view. */
  setColors: (colors: Colors) => void;
  remove: () => void;
};

/** Draws a map inside an element. */
export function createMap(container: HTMLElement, options: Options): MapHandle {
  const { textScale } = options;
  let shownColors = options.colors;
  let trail = trailBetween(options.isTrail ? options.stops : []);
  let shown = '';
  let map: Map;
  try {
    map = new Map({
      container,
      style: mapStyle({ colors: options.colors, trail, textScale }),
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
    return { showStops: () => {}, setColors: () => {}, remove: () => {} };
  }
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();

  let pins: Marker[] = [];

  // The trail is part of the map drawing, so it has to wait for the map's style.
  const drawTrail = () => map.getSource<GeoJSONSource>(TRAIL)?.setData(trail);
  map.on('style.load', drawTrail);

  // One missing tile is fine. Not reaching the map data at all is not.
  let isReady = false;
  let hasFailed = false;
  map.on('load', () => {
    // MapLibre also says "load" after giving up on the map data.
    if (hasFailed) return;
    isReady = true;
    options.onReady();
  });
  map.on('error', (event) => {
    console.warn('Map problem:', event.error?.message);
    if (!isReady && !('tile' in event)) {
      hasFailed = true;
      options.onFail();
    }
  });

  const place = (element: HTMLElement, { latitude, longitude }: Coordinates) =>
    // Without subpixel positions, pins would snap to whole pixels and jiggle.
    new Marker({ element, subpixelPositioning: true }).setLngLat([longitude, latitude]).addTo(map);

  return {
    showStops(stops, isTrail) {
      // Compare the places themselves, so redrawing the screen never moves the map.
      const next = JSON.stringify([stops, isTrail]);
      if (next === shown) return;
      pins.forEach((pin) => pin.remove());
      pins = stops.map((stop, index) =>
        place(stopPin(stop, isTrail ? index + 1 : null, options.onChoose), stop),
      );
      trail = trailBetween(isTrail ? stops : []);
      drawTrail();
      // An empty day keeps the view where it was. MapLibre skips the flight for Reduce Motion.
      if (shown && stops.length > 0) map.fitBounds(boundsOf(stops), FIT);
      shown = next;
    },
    setColors(colors) {
      if (colors === shownColors) return;
      shownColors = colors;
      map.setStyle(mapStyle({ colors, trail, textScale }));
    },
    remove: () => map.remove(),
  };
}

function openingView(stops: MapStop[]) {
  if (stops.length === 0) {
    const { longitude, latitude, zoom } = START_VIEW;
    return { center: [longitude, latitude] as [number, number], zoom };
  }
  return { bounds: boundsOf(stops), fitBoundsOptions: FIT };
}

/** Room for the pins, and never so close that a single stop loses its surroundings. */
const FIT = { padding: 56, maxZoom: 15 };

function boundsOf(stops: MapStop[]) {
  const bounds = new LngLatBounds();
  stops.forEach((stop) => bounds.extend([stop.longitude, stop.latitude]));
  return bounds;
}

/** A pin you can tap: a number on a trail, or a plain ring for a place in Maybe. */
function stopPin(stop: MapStop, number: number | null, onChoose: (stop: MapStop) => void) {
  // `mapView.css` draws it, in the colours `MapView` sets.
  const pin = document.createElement('button');
  pin.type = 'button';
  pin.className = number ? 'stop-pin' : 'stop-pin maybe-pin';
  pin.textContent = number ? String(number) : '';
  // VoiceOver reads this instead of just a number.
  pin.setAttribute('aria-label', number ? `Stop ${number}: ${stop.name}` : stop.name);
  pin.addEventListener('click', () => onChoose(stop));
  return pin;
}
