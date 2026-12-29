import { pointOn } from './flatView';
import type { FlatView } from './flatView';
import { SMALL_MAP } from './smallMapSize';

/** A copy of the small map as someone tapped it, and where it was on the screen. */
type Tapped = {
  picture: HTMLCanvasElement;
  view: FlatView;
  left: number;
  top: number;
  time: number;
};

const GROW = 420;
const FADE = 260;
/** On a slow connection, stop waiting for the detailed map after this long, in milliseconds. */
const PATIENCE = 4000;
/** A tap older than this was for something else. */
const RECENT = 2000;

let tapped: Tapped | null = null;

/** Called as the small map is tapped, so the full map can open out of it. */
export function rememberSmallMap(canvas: HTMLCanvasElement, view: FlatView) {
  const picture = document.createElement('canvas');
  picture.width = canvas.width;
  picture.height = canvas.height;
  picture.getContext('2d')?.drawImage(canvas, 0, 0);
  const { left, top } = canvas.getBoundingClientRect();
  tapped = { picture, view, left, top, time: performance.now() };
}

/**
 * Grows the small map to exactly where its places are on the full one, then fades
 * into it. Call the answer when the full map is ready. Does nothing if the full map
 * wasn't opened from the small one.
 */
export function growSmallMap(container: HTMLElement, fullView: FlatView): () => void {
  const small = tapped;
  tapped = null;
  if (!small || performance.now() - small.time > RECENT) return () => {};

  const { picture, view } = small;
  const { left, top, width, height } = container.getBoundingClientRect();
  // Both maps are flat with north up, so one only has to be moved and enlarged to fit the other.
  const scale = 2 ** (fullView.zoom - view.zoom);
  const [x, y] = pointOn(view, fullView, { width, height });
  const at = (right: number, down: number, size: number) =>
    `translate(${right}px, ${down}px) scale(${size})`;
  const start = at(small.left - left, small.top - top, 1);
  const end = at(x - (SMALL_MAP.width * scale) / 2, y - (SMALL_MAP.height * scale) / 2, scale);

  Object.assign(picture.style, {
    position: 'absolute',
    left: 0,
    top: 0,
    width: `${SMALL_MAP.width}px`,
    height: `${SMALL_MAP.height}px`,
    transformOrigin: '0 0',
    transform: end,
    imageRendering: 'pixelated',
    pointerEvents: 'none',
  });
  container.after(picture);
  container.style.opacity = '0';

  const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const grown = isStill
    ? Promise.resolve()
    : picture.animate([{ transform: start }, { transform: end }], {
        duration: GROW,
        easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      }).finished;

  let isFinished = false;
  const finish = () => {
    if (isFinished) return;
    isFinished = true;
    clearTimeout(giveUp);
    const fade = async () => {
      container.style.opacity = '';
      container.animate([{ opacity: 0 }, { opacity: 1 }], FADE);
      await picture.animate([{ opacity: 1 }, { opacity: 0 }], FADE).finished;
    };
    // Leaving the page stops the animation, and then there's nothing left to fade.
    void grown
      .then(fade)
      .catch(() => {})
      .finally(() => picture.remove());
  };
  const giveUp = setTimeout(finish, PATIENCE);
  return finish;
}
