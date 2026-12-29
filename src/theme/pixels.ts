/** How many points wide each square dot is, in everything we draw like an old game. */
export const PIXEL = 2;

/** The dot pattern old games used to blend two colours. */
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const ditherAt = (x: number, y: number) => DITHER[(y & 3) * 4 + (x & 3)];

/** A colour like `#F4EBD9` as red, green, blue and "can't see through it", for painting dot by dot. */
export const toBytes = (hex: string) => [
  ...[1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)),
  255,
];

/** A number from 0 to 1 that looks random but is always the same for a pixel. */
export function speckle(x: number, y: number): number {
  const mixed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return mixed - Math.floor(mixed);
}
