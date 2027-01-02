type Spot = { x: number; y: number };
export type Sides = [left: number, top: number, right: number, bottom: number];

/** Something with a name, and how much room that name needs. In points. */
export type Named = Spot & { width: number; height: number };
/** How far to move a name from the spot it belongs to, so it's where there's room. */
export type Placed<Item> = { item: Item; right: number; down: number };

/** The least space between two names. */
const GAP = 3;
/** How far names stay away from a pin. */
const PIN = 11;

/**
 * Finds room for names on a map, the most important ones first. Each is on its spot, or else a
 * little lower or higher. One that would cover a pin, a button or another name is left out.
 */
export function arrangeNames<Item extends Named>(
  items: Item[],
  pins: Spot[],
  buttons: Sides[],
  [left, top, right, bottom]: Sides,
): Placed<Item>[] {
  const taken = pins.map(({ x, y }): Sides => [x - PIN, y - PIN, x + PIN, y + PIN]);
  taken.push(...buttons);
  const placed: Placed<Item>[] = [];

  for (const item of items) {
    const { x, y, width, height } = item;
    const free = [0, height * 0.6, -height * 0.6].find((down) => {
      const [west, north] = [x - width / 2, y + down - height / 2];
      const [east, south] = [west + width, north + height];
      return (
        west >= left &&
        north >= top &&
        east <= right &&
        south <= bottom &&
        taken.every(
          (box) =>
            west > box[2] + GAP ||
            east < box[0] - GAP ||
            north > box[3] + GAP ||
            south < box[1] - GAP,
        )
      );
    });
    if (free === undefined) continue;
    const [west, north] = [x - width / 2, y + free - height / 2];
    taken.push([west, north, west + width, north + height]);
    placed.push({ item, right: -width / 2, down: free - height / 2 });
  }
  return placed;
}
