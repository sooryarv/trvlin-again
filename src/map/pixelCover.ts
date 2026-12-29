import { ditherAt, speckle } from './pixelArt';
import type { Grid } from './pixelArt';

/** The small map's picture with plain land around it, enough to cover the full map. */
export type Cover = {
  grid: Grid;
  land: Uint8ClampedArray;
  /** The small map's own picture, and how many pixels it is from the left and the top. */
  small: { grid: Grid; picture: Uint8ClampedArray; left: number; top: number };
  /** How many pixels wide and high the blocks are that it opens in. */
  block: number;
};

/** How many pixels the edge of the picture takes to crumble into the land around it. */
const CRUMBLE = 9;
/** How much of the time a block spends as one flat colour before it's gone. */
const FLAT = 0.3;
/** How ragged the ring of blocks is. At 0 it would be a perfect circle. */
const RAGGED = 0.22;

/**
 * Paints the cover while it opens, like a game changing screens. Blocks turn into one
 * flat colour and then disappear, in a ring that grows from the middle of the places.
 * `opened` goes from 0 to 1, and closing is the same thing backwards. `crumbled` says
 * how far the picture's edge has fallen apart, also from 0 to 1.
 */
export function paintCover(
  { grid, land, small, block }: Cover,
  { opened, crumbled }: { opened: number; crumbled: number },
): Uint8ClampedArray {
  const { width, height } = grid;
  const painted = new Uint8ClampedArray(width * height * 4);
  const middle = {
    x: small.left + small.grid.width / 2,
    y: small.top + small.grid.height / 2,
  };
  const farthest = Math.hypot(
    Math.max(middle.x, width - middle.x),
    Math.max(middle.y, height - middle.y),
  );

  /** Puts the colour the cover has at one spot on another. */
  const copy = (x: number, y: number, to: number) => {
    const column = x - small.left;
    const row = y - small.top;
    const inside = Math.min(
      column,
      row,
      small.grid.width - 1 - column,
      small.grid.height - 1 - row,
    );
    const isPicture = inside >= 0 && (inside + 1) / CRUMBLE > crumbled * ditherAt(x, y);
    const [from, at] = isPicture
      ? [small.picture, row * small.grid.width + column]
      : [land, y * width + x];
    for (let part = 0; part < 4; part++) painted[to * 4 + part] = from[at * 4 + part];
  };

  for (let top = 0; top < height; top += block) {
    for (let left = 0; left < width; left += block) {
      const x = Math.min(width - 1, left + (block >> 1));
      const y = Math.min(height - 1, top + (block >> 1));
      const away = Math.min(1, Math.hypot(x - middle.x, y - middle.y) / farthest);
      const turn = away * (1 - RAGGED) + speckle(left, top) * RAGGED;
      const since = opened * (1 + FLAT) - turn;
      if (since >= FLAT) continue;
      for (let row = top; row < Math.min(height, top + block); row++) {
        for (let column = left; column < Math.min(width, left + block); column++) {
          if (since > 0) copy(x, y, row * width + column);
          else copy(column, row, row * width + column);
        }
      }
    }
  }
  return painted;
}
