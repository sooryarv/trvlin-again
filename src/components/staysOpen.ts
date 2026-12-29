/** In points per millisecond. Faster than this is a flick. */
const FLICK = 0.3;

/**
 * Whether a row stays open after a swipe left. A flick opens or closes it in the
 * direction it went. Otherwise it stays open if more than half of its buttons are
 * showing. Moving left counts down, so an open row's shift is minus the width.
 */
export function staysOpen(shift: number, speed: number, width: number): boolean {
  if (Math.abs(speed) > FLICK) return speed < 0;
  return shift < -width / 2;
}
