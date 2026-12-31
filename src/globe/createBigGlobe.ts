import { PIXEL } from '@/theme';
import type { Colors } from '@/theme';

import { drawGlobe, MARGIN } from './drawGlobe';
import { routeThrough } from './route';
import { faceViewer } from './sphere';
import type { GlobeView } from './sphere';

/** What `BigGlobe.web.tsx` can ask the globe to do. */
export type BigGlobeHandle = {
  setTurning: (isOn: boolean) => void;
  setColors: (colors: Colors) => void;
  remove: () => void;
};

/** Lisbon, Istanbul, Samarkand and Kyoto. */
const ROUTE = routeThrough([
  [38.7, -9.15],
  [41, 29],
  [39.65, 66.96],
  [35, 135.77],
]);
/** From above, so the lower half shows the land the route crosses. */
const START: GlobeView = { longitude: 28, tilt: 74 };

/** How far it turns in a millisecond, in degrees. Once around takes a minute and a half. */
const SPEED = 0.004;
/** It moves one big pixel at a time anyway, so 15 pictures a second is plenty. */
const FRAME = 66;
/** Dots this close to the edge don't show yet. */
const EDGE = 0.05;

let lastView = START;
/** The way the big globe was turned when it was last on the screen. */
export const lastBigView = () => lastView;

/** The globe on the front page. It turns slowly with a dashed route on it, and you can spin it. */
export function createBigGlobe(canvas: HTMLCanvasElement, startColors: Colors): BigGlobeHandle {
  const brush = canvas.getContext('2d');
  const mask = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const frameAround = canvas.parentElement;
  if (!brush || !mask || !frameAround) {
    return { setTurning: () => {}, setColors: () => {}, remove: () => {} };
  }

  const prefersStill = matchMedia('(prefers-reduced-motion: reduce)');
  let colors = startColors;
  let view = START;
  let isTurning = false;
  let frame = 0;
  let finger: { id: number; x: number } | null = null;

  function draw() {
    // An even number of whole pixels keeps the globe round and every pixel square.
    const size = Math.floor(frameAround!.clientWidth / PIXEL / 2) * 2;
    if (!size) return;
    if (canvas.width !== size) {
      canvas.width = canvas.height = size;
      canvas.style.width = canvas.style.height = `${size * PIXEL}px`;
      mask!.canvas.width = mask!.canvas.height = size;
    }
    lastView = view;
    drawGlobe(brush!, mask!, {
      view,
      pins: [],
      countries: [],
      chosenId: null,
      homeLift: 0,
      ring: null,
      colors,
    });
    paintRoute(size);
  }

  function paintRoute(size: number) {
    const middle = size / 2;
    const radius = middle - MARGIN;
    const put = (x: number, y: number, color: string, wide = 2) => {
      brush!.fillStyle = color;
      brush!.fillRect(x, y, wide, wide);
    };
    const spots = ROUTE.map((dot) => {
      const [right, up, towards] = faceViewer(dot, view);
      return {
        x: Math.floor(middle + right * radius),
        y: Math.floor(middle - up * radius),
        isNear: towards > EDGE,
      };
    });
    spots.forEach(({ x, y, isNear }, index) => {
      if (isNear && index % 3 < 2) put(x - 1, y - 1, colors.accent);
    });
    const end = spots.at(-1)!;
    if (!end.isNear) return;
    // The X, first a little bigger in the colour of paper, so it stands out on land and sea.
    for (const [color, wide] of [
      [colors.card, 5],
      [colors.accent, 3],
    ] as const) {
      for (let step = -5; step <= 5; step++) {
        const x = end.x + step - (wide >> 1);
        put(x, end.y + step - (wide >> 1), color, wide);
        put(x, end.y - step - (wide >> 1), color, wide);
      }
    }
  }

  function turn() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!isTurning || prefersStill.matches) return;
    let last = performance.now();
    const next = (now: number) => {
      frame = requestAnimationFrame(next);
      if (now - last < FRAME) return;
      // It waits while a finger holds it, and goes on from there.
      if (!finger) {
        view = { ...view, longitude: view.longitude + Math.min(200, now - last) * SPEED };
        draw();
      }
      last = now;
    };
    frame = requestAnimationFrame(next);
  }

  const listening = new AbortController();
  const { signal } = listening;
  canvas.addEventListener(
    'pointerdown',
    ({ pointerId: id, clientX: x }) => {
      if (finger) return;
      canvas.setPointerCapture(id);
      finger = { id, x };
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    ({ pointerId, clientX }) => {
      if (finger?.id !== pointerId) return;
      // The surface under the finger moves with it.
      const degrees = ((finger.x - clientX) * 180) / Math.PI / (canvas.clientWidth / 2);
      finger.x = clientX;
      view = { ...view, longitude: view.longitude + degrees };
      draw();
    },
    { signal },
  );
  for (const over of ['pointerup', 'pointercancel'] as const) {
    canvas.addEventListener(over, () => (finger = null), { signal });
  }
  prefersStill.addEventListener('change', turn, { signal });

  const resizing = new ResizeObserver(draw);
  resizing.observe(frameAround);

  return {
    setTurning(isOn) {
      isTurning = isOn;
      turn();
    },
    setColors(next) {
      if (next === colors) return;
      colors = next;
      draw();
    },
    remove() {
      cancelAnimationFrame(frame);
      listening.abort();
      resizing.disconnect();
    },
  };
}
