/** Where a sheet can rest: a strip at the bottom, about half the screen, or nearly all of it. */
export type SheetSize = 'small' | 'half' | 'tall';
export type SheetHeights = Record<SheetSize, number>;

const SIZES: SheetSize[] = ['small', 'half', 'tall'];
/** In points per millisecond. Faster than this is a flick. */
const FLICK = 0.3;

/**
 * The three heights, in order even on a short screen, like an iPhone on its side. `share` is how
 * much of the screen the middle one takes, if that's enough for the `least` it has to show.
 */
export function sheetHeights(
  room: number,
  small: number,
  clearAbove: number,
  share = 0.5,
  least = small + 100,
): SheetHeights {
  const tall = Math.max(small, room - clearAbove);
  return { small, half: Math.min(tall, Math.max(room * share, least)), tall };
}

/** Where to rest after a drag. A flick goes one step its own way, and otherwise the nearest wins. */
export function restingSize(height: number, speed: number, heights: SheetHeights): SheetSize {
  if (speed > FLICK) return SIZES.find((size) => heights[size] > height) ?? 'tall';
  if (speed < -FLICK) return SIZES.findLast((size) => heights[size] < height) ?? 'small';
  const away = (size: SheetSize) => Math.abs(heights[size] - height);
  return SIZES.reduce((best, size) => (away(size) < away(best) ? size : best));
}

/**
 * Which part of a list someone is reading, given how tall each part is. The line
 * it looks at slides from the top of the list to the bottom as you scroll, so the
 * last parts get their turn even when they can't reach the top.
 */
export function partInView(parts: number[], offset: number, viewport: number): number {
  const total = parts.reduce((sum, height) => sum + height, 0);
  const furthest = Math.max(1, total - viewport);
  const scrolled = Math.min(furthest, Math.max(0, offset));
  const line = scrolled + viewport * (scrolled / furthest);

  let bottom = 0;
  const part = parts.findIndex((height) => line < (bottom += height));
  return part < 0 ? parts.length - 1 : part;
}
