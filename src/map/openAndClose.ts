import type { SmallMapHandle } from './createSmallMap';
import type { FlatView } from './flatView';
import { lineUp } from './lineUp';
import type { Box, Move } from './lineUp';
import { paintCover } from './pixelCover';
import type { Cover } from './pixelCover';

/** The full map: a window that opens and closes, everything that moves inside it, and the map. */
export type FullMapParts = { frame: HTMLElement; inside: HTMLElement; map: HTMLElement };

/** How long the window takes to grow out of the corner, and to shrink back, in milliseconds. */
const GROW = 440;
const SHRINK = 360;
/** How long the blocks take, and how much of that is over before the window moves with them. */
const BLOCKS = 380;
const GROW_FIRST = 240;
const BLOCKS_FIRST = 200;
/** With Reduce Motion there's only a fade. */
const FADE = 280;
/** Quick to start and slow to settle, like Apple's own sheets. */
const EASING = 'cubic-bezier(0.32, 0.72, 0, 1)';
/** On a slow connection, stop waiting for the detailed map after this long. */
const PATIENCE = 4000;
/** How big the blocks are on the screen, in points. */
const BLOCK = 28;

type SmallMapOnPage = { canvas: HTMLCanvasElement; map: SmallMapHandle };
let onPage: SmallMapOnPage | null = null;
/** What's over the full map while it opens or closes. */
let cover: ReturnType<typeof createCover> | null = null;

/** Called by the small map while it's on a page. The answer takes it away again. */
export function registerSmallMap(canvas: HTMLCanvasElement, map: SmallMapHandle): () => void {
  const small = { canvas, map };
  onPage = small;
  return () => {
    if (onPage === small) onPage = null;
  };
}

const isStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = ({ x, y, scale }: Move) => `translate(${x}px, ${y}px) scale(${scale})`;
const WIDE = 'inset(0px round 0px)';

/** Where the small map is within the full one, and how the full one has to move to match it. */
function measure({ canvas, map }: SmallMapOnPage, frame: HTMLElement, fullView: FlatView) {
  const outer = frame.getBoundingClientRect();
  const inner = canvas.getBoundingClientRect();
  const { width, height } = inner;
  const box = { left: inner.left - outer.left, top: inner.top - outer.top, width, height };
  const move = lineUp({ box, view: map.view() }, { size: outer, view: fullView });
  const right = outer.width - box.left - width;
  const bottom = outer.height - box.top - height;
  const corner = `inset(${box.top}px ${right}px ${bottom}px ${box.left}px round 2px)`;
  return { box, move, corner };
}

/** The small map's picture, blown up over the full one, with plain land around it. */
function createCover({ inside }: FullMapParts, small: SmallMapOnPage, box: Box, move: Move) {
  const canvas = document.createElement('canvas');
  const brush = canvas.getContext('2d');
  const smallGrid = { width: small.canvas.width, height: small.canvas.height };
  // Everything here is in points on the full map, before it moves.
  const pixel = box.width / smallGrid.width / move.scale;
  const left = (box.left - move.x) / move.scale;
  const top = (box.top - move.y) / move.scale;
  const pixelsTo = (distance: number) => Math.max(0, Math.ceil(distance / pixel));
  const before = { x: pixelsTo(left), y: pixelsTo(top) };
  const grid = {
    width:
      before.x + smallGrid.width + pixelsTo(inside.offsetWidth - left - box.width / move.scale),
    height:
      before.y + smallGrid.height + pixelsTo(inside.offsetHeight - top - box.height / move.scale),
  };
  canvas.width = grid.width;
  canvas.height = grid.height;
  Object.assign(canvas.style, {
    position: 'absolute',
    left: `${left - before.x * pixel}px`,
    top: `${top - before.y * pixel}px`,
    width: `${grid.width * pixel}px`,
    height: `${grid.height * pixel}px`,
    imageRendering: 'pixelated',
    pointerEvents: 'none',
  });

  const land = small.map.land(grid);
  const state = { opened: 0, crumbled: 0 };
  let frame = 0;

  function paint() {
    // Asks every time, because the small map may still be on its way to another day.
    const picture = small.map.picture();
    if (!picture || !brush) return;
    const scene: Cover = {
      grid,
      land,
      small: { grid: smallGrid, picture, left: before.x, top: before.y },
      block: Math.max(1, Math.round(BLOCK / pixel)),
    };
    const painted = new Uint8ClampedArray(paintCover(scene, state));
    brush.putImageData(new ImageData(painted, grid.width), 0, 0);
  }

  inside.append(canvas);
  return {
    state,
    paint,
    /** Calls `step` with the time since the start until it answers that it's done. */
    run(step: (time: number) => boolean) {
      cancelAnimationFrame(frame);
      let start: number | null = null;
      const next = (now: number) => {
        // Gone from the page, for example because someone used the browser's own back button.
        if (!canvas.isConnected) return;
        start ??= now;
        const isDone = step(now - start);
        paint();
        if (!isDone) frame = requestAnimationFrame(next);
      };
      frame = requestAnimationFrame(next);
    },
    remove() {
      cancelAnimationFrame(frame);
      canvas.remove();
    },
  };
}

const part = (time: number, duration: number) => Math.min(1, Math.max(0, time / duration));

/**
 * Opens the full map out of the small one. The window grows from the corner, over the page
 * behind it, with every place on the same spot in both maps. Then the pixels open up in
 * blocks, with the detailed map behind them. Call the answer once that one is ready to be
 * seen. Does nothing if there's no small map to open from.
 */
export function openFromSmallMap(parts: FullMapParts, fullView: FlatView): () => void {
  const { frame, inside } = parts;
  cover = null;
  if (!onPage) return () => {};
  if (isStill()) {
    frame.animate([{ opacity: 0 }, { opacity: 1 }], FADE);
    return () => {};
  }

  const { box, move, corner } = measure(onPage, frame, fullView);
  const timing = { duration: GROW, easing: EASING };
  frame.animate([{ clipPath: corner }, { clipPath: WIDE }], timing);
  inside.animate([{ transform: css(move) }, { transform: 'none' }], timing);

  const opening = createCover(parts, onPage, box, move);
  cover = opening;
  opening.paint();
  let isReady = false;
  let readyAt: number | null = null;
  opening.run((time) => {
    if (isReady || time > PATIENCE) readyAt ??= Math.max(time, GROW_FIRST);
    opening.state.crumbled = part(time, GROW);
    opening.state.opened = readyAt === null ? 0 : part(time - readyAt, BLOCKS);
    if (opening.state.opened < 1) return false;
    opening.remove();
    return true;
  });
  return () => {
    isReady = true;
  };
}

/** The same the other way round, back to wherever the small map is now. */
export async function closeToSmallMap(parts: FullMapParts, fullView: FlatView): Promise<void> {
  const { frame, inside } = parts;
  if (!onPage) return;
  // A moment for the page behind to go to the right day, and for its small map to follow.
  await nextFrame();
  await nextFrame();
  if (!onPage) return;
  if (isStill()) return finished(frame.animate([{ opacity: 1 }, { opacity: 0 }], stay(FADE)));

  // Starts from what's on the screen now, even if that's halfway through opening.
  const { clipPath } = getComputedStyle(frame);
  const { transform } = getComputedStyle(inside);
  const { box, move, corner } = measure(onPage, frame, fullView);
  const wasOpened = cover ? cover.state.opened : 1;
  cover?.remove();
  [...frame.getAnimations(), ...inside.getAnimations()].forEach((running) => running.cancel());

  const closing = createCover(parts, onPage, box, move);
  cover = closing;
  const first = BLOCKS_FIRST * wasOpened;
  closing.run((time) => {
    closing.state.opened = wasOpened * (1 - part(time, BLOCKS));
    closing.state.crumbled = 1 - part(time - first, SHRINK * 0.6);
    return time > first + SHRINK;
  });

  const timing = { ...stay(SHRINK), delay: first, easing: EASING };
  const start = clipPath === 'none' ? WIDE : clipPath;
  inside.animate([{ transform }, { transform: css(move) }], timing);
  frame.animate([{ clipPath: start }, { clipPath: corner }], timing);
  // It's on top of the same picture by now, so this only brings back the small map's buttons.
  await finished(
    frame.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], {
      ...stay(SHRINK),
      delay: first,
    }),
  );
}

/** Shows the first picture until it starts, and the last one until the full map goes away. */
const stay = (duration: number): KeyframeAnimationOptions => ({ duration, fill: 'both' });

/** A page in the background doesn't animate, and nobody should get stuck on the map for that. */
const within = (time: number) => new Promise<void>((resolve) => setTimeout(resolve, time));
const nextFrame = () =>
  Promise.race([new Promise((resolve) => requestAnimationFrame(resolve)), within(50)]);

async function finished(animation: Animation): Promise<void> {
  await Promise.race([animation.finished.catch(() => {}), within(1200)]);
}
