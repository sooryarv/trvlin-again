import { pointOn } from './flatView';
import type { FlatView, Size } from './flatView';

export type Box = Size & { left: number; top: number };
/** Move something by `x` and `y`, then resize it from its top left corner. */
export type Move = { x: number; y: number; scale: number };

/** Outside these, one map is so much closer than the other that lining them up only looks wild. */
const LEAST = 0.1;
const MOST = 0.9;

/**
 * How to move and shrink the full map so its places sit exactly on the same places of
 * the small one. Both maps are flat with north up, so that's all it takes. If someone
 * has wandered off to another part of the world, the full map just shrinks to fit.
 */
export function lineUp(
  small: { box: Box; view: FlatView | null },
  full: { size: Size; view: FlatView },
): Move & { isExact: boolean } {
  const { box } = small;
  const middle = { x: box.left + box.width / 2, y: box.top + box.height / 2 };

  if (small.view) {
    const scale = 2 ** (small.view.zoom - full.view.zoom);
    const [x, y] = pointOn(small.view, full.view, full.size);
    const isInSight = x >= 0 && x <= full.size.width && y >= 0 && y <= full.size.height;
    if (isInSight && scale >= LEAST && scale <= MOST) {
      return { x: middle.x - x * scale, y: middle.y - y * scale, scale, isExact: true };
    }
  }

  const scale = Math.max(box.width / full.size.width, box.height / full.size.height);
  return {
    x: middle.x - (full.size.width / 2) * scale,
    y: middle.y - (full.size.height / 2) * scale,
    scale,
    isExact: false,
  };
}
