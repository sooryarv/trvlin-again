/** In points per millisecond. Faster than this is a flick. */
const FLICK = 0.3;

/** Which side's buttons are showing: 1 is the left, -1 is the right, and 0 is neither. */
export type Side = 1 | 0 | -1;

/**
 * Where a row rests after a swipe. A flick opens or closes it in the direction it
 * went. Otherwise it stays open if more than half of the buttons are showing.
 */
export function swipeRest(shift: number, speed: number, width: number): Side {
  const side = Math.sign(shift) as Side;
  if (Math.abs(speed) > FLICK) return Math.sign(speed) === side ? side : 0;
  return Math.abs(shift) > width / 2 ? side : 0;
}
