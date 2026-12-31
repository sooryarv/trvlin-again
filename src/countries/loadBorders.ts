/** Where a country is, and its shape. Small ones have none: our globe has fewer than four dots for them. */
export type Border = {
  /** Its middle: latitude, longitude. */
  at: [number, number];
  /** Outlines as longitude, latitude, longitude, latitude and so on. */
  shapes: number[][];
};
export type Borders = Record<string, Border>;

/**
 * The borders are for people with countries on their lists, so the rest of the app doesn't wait
 * for them. They're Natural Earth's (1:110m), rounded to a tenth of a degree. Crimea, Somaliland
 * and the north of Cyprus are drawn the way the UN sees them.
 */
export async function loadBorders(): Promise<Borders> {
  const { default: borders } = await import('./borders.json');
  return borders as unknown as Borders;
}
