/** Where a country is, and its shape. */
export type Border = {
  /** Its middle: latitude, longitude. */
  at: [number, number];
  /** Outlines as longitude, latitude, longitude, latitude and so on. Only Tuvalu has none. */
  shapes: number[][];
};
export type Borders = {
  countries: Record<string, Border>;
  /** Land that's in no country on our list, like Greenland and Antarctica. */
  others: number[][];
};

/**
 * The borders are for people with countries on their lists and for the big globe, so the rest of
 * the app doesn't wait for them. They're Natural Earth's (1:110m), rounded to a tenth of a degree,
 * and the smallest countries come from its finer set (1:50m). Crimea, Somaliland and the north of
 * Cyprus are drawn the way the UN sees them.
 */
export async function loadBorders(): Promise<Borders> {
  const { default: borders } = await import('./borders.json');
  return borders as unknown as Borders;
}
