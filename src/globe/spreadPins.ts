/** Where a pin belongs, and how far round the front it has come: 0 at the edge, 1 when it's well in view. */
export type Spot = { x: number; y: number; inView: number };

/** How many rounds of nudging. Pins settle well before this. */
const ROUNDS = 24;

/**
 * Nudges pins apart until they no longer overlap, so nearby trips can each be
 * seen and tapped. A pin never goes further than `reach` from where it belongs,
 * so a very crowded corner still overlaps a little instead of drifting away.
 */
export function spreadPins(
  spots: Spot[],
  { gap, reach }: { gap: number; reach: number },
): { x: number; y: number }[] {
  const pins = spots.map(({ x, y }) => ({ x, y }));

  for (let round = 0; round < ROUNDS; round++) {
    for (let i = 0; i < pins.length; i++) {
      for (let j = i + 1; j < pins.length; j++) {
        // Pins make room bit by bit as they come round the edge, so none of them jump.
        const wanted = gap * Math.min(spots[i].inView, spots[j].inView);
        let [across, down] = [pins[j].x - pins[i].x, pins[j].y - pins[i].y];
        const apart = Math.hypot(across, down);
        if (apart >= wanted) continue;
        // Two trips to the same place have no direction to go in, so pick one.
        if (apart < 0.01) [across, down] = [Math.cos(j * 2.4), Math.sin(j * 2.4)];
        const push = (wanted - apart) / 2 / (apart < 0.01 ? 1 : apart);
        pins[i] = { x: pins[i].x - across * push, y: pins[i].y - down * push };
        pins[j] = { x: pins[j].x + across * push, y: pins[j].y + down * push };
      }
    }
    pins.forEach((pin, i) => {
      const [across, down] = [pin.x - spots[i].x, pin.y - spots[i].y];
      const far = Math.hypot(across, down);
      if (far <= reach) return;
      pins[i] = { x: spots[i].x + (across / far) * reach, y: spots[i].y + (down / far) * reach };
    });
  }
  return pins;
}
