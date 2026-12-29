type Point = { x: number; y: number };

/** How tall the part you can tap is, in points. The name you see inside it is shorter. */
const HEIGHT = 44;
/** From the middle of a pin to its edge. */
const PIN = 9;

/**
 * Where to put the name of a pin: above it, or else below or beside it, wherever
 * it covers the fewest other pins. It always stays on the globe.
 */
export function placeName(pin: Point, others: Point[], width: number, globe: number): Point {
  const across = Math.max(0, Math.min(globe - width, pin.x - width / 2));
  const spots: Point[] = [
    { x: across, y: pin.y - HEIGHT - PIN - 1 },
    { x: across, y: pin.y + PIN + 1 },
    { x: pin.x + PIN + 5, y: pin.y - HEIGHT / 2 },
    { x: pin.x - PIN - 5 - width, y: pin.y - HEIGHT / 2 },
  ];
  const covered = ({ x, y }: Point) =>
    others.filter(
      (other) =>
        other.x > x - PIN && other.x < x + width + PIN && other.y > y - PIN && other.y < y + HEIGHT + PIN,
    ).length;
  const isOnGlobe = ({ x, y }: Point) =>
    x >= 0 && x + width <= globe && y >= 0 && y + HEIGHT <= globe;

  return spots
    .filter(isOnGlobe)
    .reduce((best, spot) => (covered(spot) < covered(best) ? spot : best), spots[pin.y > 60 ? 0 : 1]);
}
