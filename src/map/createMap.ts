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
  onTap: (location: Coordinates) => void;
  onReady: () => void;
  /** The map never appeared, so there's nothing to look at. */
  onFail: () => void;
};

/** What the rest of `src/map` can ask a map to do. */
export type MapHandle = {
  showStops: (stops: MapStop[]) => void;
  markSpot: (spot: Coordinates | null) => void;
  /** Switches between the day and night maps, without moving the view. */
  setColors: (colors: Colors) => void;
  remove: () => void;
};

/** Draws a map inside an element. */
export function createMap(container: HTMLElement, options: Options): MapHandle {
  const { textScale } = options;
  let shownColors = options.colors;
  let trail = trailBetween(options.stops);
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
    return { showStops: () => {}, markSpot: () => {}, setColors: () => {}, remove: () => {} };
  }
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();

  let pins: Marker[] = [];
  let spot: Marker | null = null;

  // The trail is part of the map drawing, so it has to wait for the map's style.
  const drawTrail = () => map.getSource<GeoJSONSource>(TRAIL)?.setData(trail);
  map.on('style.load', drawTrail);

  map.on('click', (event) => {
    // The map repeats sideways, so bring the longitude back within -180 to 180.
    const { lat, lng } = event.lngLat.wrap();
    options.onTap({ latitude: lat, longitude: lng });
  });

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
    showStops(stops) {
      pins.forEach((pin) => pin.remove());
      pins = stops.map((stop, index) => place(stopPin(index + 1, stop.name), stop));
      trail = trailBetween(stops);
      drawTrail();
    },
    markSpot(location) {
      spot?.remove();
      spot = location && place(pinElement('spot-pin', 'Marked spot'), location);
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
  const bounds = new LngLatBounds();
  stops.forEach((stop) => bounds.extend([stop.longitude, stop.latitude]));
  return { bounds, fitBoundsOptions: { padding: 56, maxZoom: 15 } };
}

function stopPin(number: number, name: string) {
  // VoiceOver reads this instead of just a number.
  const pin = pinElement('stop-pin', `Stop ${number}: ${name}`);
  pin.textContent = String(number);
  return pin;
}

/** An element for a pin. `mapView.css` draws it, in the colours `MapView` sets. */
function pinElement(className: string, label: string) {
  const pin = document.createElement('div');
  pin.className = `map-pin ${className}`;
  pin.setAttribute('role', 'img');
  pin.setAttribute('aria-label', label);
  return pin;
}
