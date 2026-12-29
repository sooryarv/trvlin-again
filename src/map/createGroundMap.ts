import { Map, setWorkerUrl } from 'maplibre-gl';

import type { FlatView } from './flatView';
import { groundStyle } from './groundStyle';
import { WORKER_URL } from './workerUrl';

setWorkerUrl(WORKER_URL);

type Options = {
  view: FlatView;
  /** How wide its roads are, in points. */
  road: number;
  /** How many dots it draws for each point. */
  sharpness: number;
  /** The drawing can be read now. The browser clears it straight after. */
  onDrawn: (picture: HTMLCanvasElement) => void;
  onError: () => void;
};

/** What `createSmallMap.ts` can ask the plain map to do. */
export type GroundMap = {
  look: (view: FlatView) => void;
  /** Draws what there is so far, without waiting for the rest. */
  drawNow: () => void;
  remove: () => void;
};

const camera = ({ longitude, latitude, zoom }: FlatView) => ({
  center: [longitude, latitude] as [number, number],
  zoom,
});

/** A plain version of the real map, for reading and not for looking at. */
export function createGroundMap(hidden: HTMLElement, options: Options): GroundMap {
  const map = new Map({
    container: hidden,
    style: groundStyle(options.road),
    ...camera(options.view),
    interactive: false,
    // The credit is beside the small map, where there's room to read it.
    attributionControl: false,
    fadeDuration: 0,
    pixelRatio: options.sharpness,
  });
  const drawn = () => options.onDrawn(map.getCanvas());
  map.on('idle', drawn);
  map.on('error', (event) => {
    console.warn('Small map problem:', event.error?.message);
    options.onError();
  });

  return {
    look: (view) => void map.jumpTo(camera(view)),
    drawNow() {
      map.redraw();
      drawn();
    },
    remove: () => map.remove(),
  };
}
