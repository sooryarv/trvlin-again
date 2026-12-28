import { getVersion, Map, setWorkerUrl } from 'maplibre-gl';

import { MAP_STYLE_URL, START_VIEW } from './mapStyle';

// MapLibre prepares tiles in a background worker, so the map stays smooth while
// you move it. The worker is a separate file, copied into `public/` on install.
// The version stops browsers from reusing an old copy after an update.
setWorkerUrl(`/maplibre-gl-worker.mjs?v=${getVersion()}`);

type Options = {
  onReady: () => void;
  /** The map never appeared, so there's nothing to look at. */
  onFail: () => void;
};

/** Draws a map inside an element. Returns a function that removes it again. */
export function createMap(container: HTMLElement, { onReady, onFail }: Options): () => void {
  let map: Map;
  try {
    map = new Map({
      container,
      style: MAP_STYLE_URL,
      center: [START_VIEW.longitude, START_VIEW.latitude],
      zoom: START_VIEW.zoom,
      // Always show the credit in full. The map data's licence asks for it.
      attributionControl: { compact: false },
      // North stays up, so nobody gets lost and we don't need a compass button.
      dragRotate: false,
      touchPitch: false,
    });
  } catch {
    // The browser can't draw maps at all, for example with WebGL turned off.
    onFail();
    return () => {};
  }
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();

  // One missing tile is fine. Failing before the map first appears is not.
  let isReady = false;
  map.on('load', () => {
    isReady = true;
    onReady();
  });
  map.on('error', (event) => {
    console.warn('Map problem:', event.error?.message);
    if (!isReady && !('sourceId' in event)) onFail();
  });

  return () => map.remove();
}
