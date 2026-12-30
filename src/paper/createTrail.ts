import type { Colors } from '@/theme';

import { drawTrail, toDots } from './drawPaper';
import { measurePage } from './measurePage';
import { depthsOf, movePen, penGoal, stepsUntil } from './pen';
import { resize } from './resize';
import { layTrail } from './trail';
import type { Step } from './trail';

/**
 * Once a page changes, the trail waits this long for it to settle, in milliseconds. That's a little
 * longer than things take to glide to a new place.
 */
const SETTLE = 320;

type Paint = Colors['paper'];

/** What `Paper.web.tsx` can ask the trail to do. */
export type TrailHandle = {
  /** Something on the page may have moved, so the trail may need a new way. */
  settle: () => void;
  setColors: (colors: Paint) => void;
  remove: () => void;
};

/**
 * The trail down a page. It draws itself as you scroll and what's drawn stays. When something
 * on the page moves, it finds a new way and shows that at once, as far as it had got.
 */
export function createTrail(canvas: HTMLCanvasElement, colors: Paint): TrailHandle {
  const page = canvas.parentElement;
  const view = page?.parentElement;
  if (!page || !view) return { settle: () => {}, setColors: () => {}, remove: () => {} };

  const prefersStill = matchMedia('(prefers-reduced-motion: reduce)');
  const watched = new WeakSet<Element>();
  let laid = '';
  let brush: CanvasRenderingContext2D | null = null;
  let steps: Step[] = [];
  let depths: number[] = [];
  /** How many steps the pen has done. It can be partway through one. */
  let at = 0;
  /** How far down the page it has been. */
  let deepest = 0;
  let pageHeight = 0;
  let frame = 0;
  let settling: ReturnType<typeof setTimeout> | undefined;

  function lay() {
    // A page that's behind another one has no size.
    if (!page!.clientWidth) return;
    for (const card of page!.querySelectorAll('[data-paper]')) {
      if (watched.has(card)) continue;
      watched.add(card);
      resizing.observe(card);
    }
    const measured = measurePage(page!);
    const next = JSON.stringify([measured, colors.trail]);
    if (next === laid) return follow();
    laid = next;
    pageHeight = measured.height;
    steps = layTrail(measured);
    depths = depthsOf(steps);
    brush = resize(canvas, toDots(measured.width), toDots(measured.height));
    at = 0;
    drawTo(stepsUntil(depths, deepest));
    follow();
  }

  function drawTo(next: number) {
    if (brush) drawTrail(brush, steps.slice(Math.floor(at), Math.floor(next)), colors);
    at = next;
    if (at >= 1) deepest = Math.max(deepest, depths[Math.floor(at) - 1]);
  }

  /** Lets the pen draw until it has caught up with the page. */
  function follow() {
    if (frame) return;
    let last: number | null = null;
    const next = (now: number) => {
      const goal = penGoal({ top: view!.scrollTop, screen: view!.clientHeight, page: pageHeight });
      const to = prefersStill.matches ? steps.length : stepsUntil(depths, goal);
      const seconds = Math.min(0.05, (now - (last ?? now - 16)) / 1000);
      last = now;
      if (to > at) drawTo(prefersStill.matches ? to : movePen(at, to, seconds));
      frame = to > at ? requestAnimationFrame(next) : 0;
    };
    frame = requestAnimationFrame(next);
  }

  function settle() {
    clearTimeout(settling);
    settling = setTimeout(lay, SETTLE);
  }

  // The first time there's nothing to wait for.
  const resizing = new ResizeObserver(() => (laid ? settle() : lay()));
  resizing.observe(page);
  resizing.observe(view);
  view.addEventListener('scroll', follow, { passive: true });

  return {
    settle,
    setColors(next) {
      colors = next;
      settle();
    },
    remove() {
      cancelAnimationFrame(frame);
      clearTimeout(settling);
      resizing.disconnect();
      view.removeEventListener('scroll', follow);
    },
  };
}
