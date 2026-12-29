import { speckle } from '@/theme';

/** How many dots the map repeats after, both across and down. */
export const TILE = 480;

/**
 * Soft random hills. `size` is how many dots apart they are, and has to fit into `TILE` a
 * whole number of times, so the right edge continues on the left. `height` is their share.
 */
type Hills = { size: number; seed: number; height: number };

/** How high the ground is at a dot, from 0 to 1. */
export type Land = (x: number, y: number) => number;

/** Adds up some hills. It works out the whole tile at once, so asking about a dot is quick. */
export function makeLand(layers: Hills[]): Land {
  const land = new Float32Array(TILE * TILE);
  for (const { size, seed, height } of layers) {
    // Picking the random numbers is the slow part, so that's only done once for each hill.
    const around = TILE / size;
    const peaks = Array.from({ length: around ** 2 }, (_, i) =>
      speckle((i % around) + seed, Math.floor(i / around) + seed * 3),
    );
    const steps = Array.from({ length: size }, (_, i) => (i / size) ** 2 * (3 - (2 * i) / size));
    for (let y = 0; y < TILE; y++) {
      const row = Math.floor(y / size) * around;
      const below = (row + around) % peaks.length;
      const down = steps[y % size];
      for (let column = 0; column < around; column++) {
        const next = (column + 1) % around;
        const left = peaks[row + column] + (peaks[below + column] - peaks[row + column]) * down;
        const right = peaks[row + next] + (peaks[below + next] - peaks[row + next]) * down;
        const start = y * TILE + column * size;
        for (let i = 0; i < size; i++)
          land[start + i] += (left + (right - left) * steps[i]) * height;
      }
    }
  }
  return (x, y) => land[(y % TILE) * TILE + (x % TILE)];
}

/** Big hills with smaller ones on them, like clouds or stains. `size` is the biggest. */
export const makeClouds = (size: number, seed: number) =>
  makeLand([
    { size, seed, height: 0.55 },
    { size: size / 2, seed: seed + 11, height: 0.28 },
    { size: size / 4, seed: seed + 23, height: 0.17 },
  ]);
