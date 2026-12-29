import { PIXEL } from '@/theme';

import type { Step } from './trail';

/** Which part of a page is on the screen, in points. */
export type Look = { top: number; screen: number; page: number };

/** The slowest the pen goes, in steps a second. */
const PACE = 240;
/** How quickly it closes the gap when it's far behind. Higher is faster. */
const HURRY = 4.4;

/**
 * How far down the page the trail has been by each step, in points. The trail sometimes goes
 * up a little, and this doesn't, so everything before a step is always drawn before it.
 */
export function depthsOf(steps: Step[]): number[] {
  let deepest = 0;
  return steps.map(({ y }) => (deepest = Math.max(deepest, y * PIXEL)));
}

/**
 * How far down the page the trail should be drawn. That's three quarters down the screen at
 * first, so you see it being drawn, and just past the bottom at the end of the page, so the last
 * X always shows.
 */
export function penGoal({ top, screen, page }: Look): number {
  const most = page - screen;
  // A page that fits on the screen is at its end already.
  const done = most > 1 ? Math.max(0, Math.min(1, top / most)) : 1;
  return top + screen * (0.75 + 0.3 * done);
}

/** How many steps are drawn once the pen is this far down the page. */
export function stepsUntil(depths: number[], goal: number): number {
  const next = depths.findIndex((depth) => depth > goal);
  return next < 0 ? depths.length : next;
}

/** Where the pen is some seconds later. It hurries when it's far behind and never overshoots. */
export function movePen(at: number, to: number, seconds: number): number {
  const left = to - at;
  if (left <= 0) return at;
  return at + Math.min(left, Math.max(PACE * seconds, left * (1 - Math.exp(-HURRY * seconds))));
}
