import { getVersion } from 'maplibre-gl';

/**
 * MapLibre prepares tiles in a background worker, so a map stays smooth while you
 * move it. The worker is a separate file, copied into `public/` on install. The
 * version stops browsers from reusing an old copy after an update.
 */
export const WORKER_URL = `/maplibre-gl-worker.mjs?v=${getVersion()}`;
