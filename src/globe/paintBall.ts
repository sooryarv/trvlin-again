import { ditherAt } from '@/theme';
import type { Colors } from '@/theme';

import type { Ball } from './outlines';
import { BORDER, CHOSEN, LAND, LINE, VISITED, WISHLIST } from './readBall';

/** What a pixel is before any land goes on: a tone from 0 to 2, or one of these. */
const RIM = 3;
const OUTSIDE = 4;

/** The light and shade on a ball, and what it was worked out for. */
export type Shading = { key: string; pixels: Uint8Array };

/**
 * The light never moves, so this only has to be worked out again when the ball moves or grows.
 * It goes row by row, without making lists, because it can be a third of a million pixels.
 */
function shadeBall(
  shading: Shading,
  width: number,
  { x: midX, y: midY, radius }: Ball,
  calm: number,
) {
  const key = `${width} ${midX} ${midY} ${radius} ${calm}`;
  if (shading.key === key) return;
  shading.key = key;
  const { pixels } = shading;
  const reach = radius * radius;
  const strength = 2.1 * (1 - calm);
  pixels.fill(OUTSIDE);
  for (let y = 0, row = 0; row < pixels.length; y++, row += width) {
    const down = y + 0.5 - midY;
    const half = Math.sqrt(reach - down * down);
    // Above and below the ball there's no square root to take.
    if (!(half > 0)) continue;
    const last = Math.min(width - 1, Math.floor(midX + half - 0.5));
    for (let x = Math.max(0, Math.ceil(midX - half - 0.5)); x <= last; x++) {
      const across = x + 0.5 - midX;
      const away = across * across + down * down;
      const furthest = Math.max(Math.abs(across), Math.abs(down));
      if (away + 1 + 2 * furthest > reach) {
        pixels[row + x] = RIM;
      } else if (strength === 0) {
        pixels[row + x] = 0;
      } else {
        // The light comes from the top left. Up close it's too far away to see.
        const light = Math.sqrt(1 - away / reach) * 0.74 - (across * 0.45 + down * 0.5) / radius;
        const tone = (1 - light) * strength + ditherAt(x, y);
        pixels[row + x] = tone < 1 ? 0 : tone < 2 ? 1 : 2;
      }
    }
  }
}

/** A colour as the one number a canvas stores for it: alpha, blue, green, red. */
function toPixel(hex: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return (255 << 24) | (blue << 16) | (green << 8) | red;
}

/**
 * Colours every pixel of the ball. This runs on every frame, so it does as little as it can.
 * `detail` goes from 0 to 1 as you get closer: borders appear, and the shade goes away.
 */
export function paintBall(
  picture: ImageData,
  pixels: Uint8Array,
  shading: Shading,
  ball: Ball,
  detail: number,
  { globe, text }: Colors,
) {
  const { width, height } = picture;
  shadeBall(shading, width, ball, detail);
  const shades = shading.pixels;
  const out = new Int32Array(picture.data.buffer);
  out.fill(0);

  const [sea, land, visited] = [globe.sea, globe.land, globe.visited].map((t) => t.map(toPixel));
  const [foam, cliff, rim, ink] = [globe.foam, globe.cliff, globe.rim, text].map(toPixel);
  const { visitedEdge, visitedLine, goBack, wishlist } = globe;
  const [edge, line, back, dots] = [visitedEdge, visitedLine, goBack, wishlist].map(toPixel);

  const [firstRow, lastRow] = [
    Math.max(0, Math.floor(ball.y - ball.radius)),
    Math.min(height, Math.ceil(ball.y + ball.radius)),
  ];
  /** Whether a pixel shows borders already, or still the foam along the coast. */
  const isDetailed = (x: number, y: number) => ditherAt(x, y) < detail;

  for (let y = firstRow; y < lastRow; y++) {
    for (let x = 0, pixel = y * width; x < width; x++, pixel++) {
      const shade = shades[pixel];
      if (shade === OUTSIDE) continue;
      if (shade === RIM) {
        out[pixel] = rim;
        continue;
      }
      const own = pixels[pixel];
      // Beside the screen it goes on like this, so nothing gets a line along the edge.
      const left = x > 0 ? pixels[pixel - 1] : own;
      const right = x < width - 1 ? pixels[pixel + 1] : own;
      const above = y > 0 ? pixels[pixel - width] : own;
      const below = y < height - 1 ? pixels[pixel + width] : own;
      if (!(own & LAND)) {
        const isShore = ((left | right | above | below) & LAND) > 0;
        const isWave = detail === 1 && (x & 3) === 0 && (y & 3) === ((x & 7) === 0 ? 0 : 2);
        const isFoam = isShore && !isDetailed(x, y);
        out[pixel] = isFoam ? foam : isWave ? sea[1] : sea[shade];
        continue;
      }
      const around = left & right & above & below;
      if (own & CHOSEN && !(around & CHOSEN)) {
        out[pixel] = ink;
        continue;
      }
      const isCliff = !(below & LAND);
      const list = own & VISITED || own & WISHLIST;
      if (!list) {
        const isLine = own & BORDER || !(around & LAND);
        out[pixel] = isCliff || (isLine && isDetailed(x, y)) ? cliff : land[shade];
        continue;
      }
      // Land you've been to is green with a line around it. Where you'd like to go has dots and
      // dashes. Where you'd go back to is green with dots. The cliff counts too: of a country
      // like Cuba, it's all a small globe has room for.
      if (isCliff) {
        out[pixel] = list === VISITED ? edge : (x + y) % 2 === 0 ? dots : cliff;
        continue;
      }
      const isEdge = !(around & list);
      const isLine = isEdge || (own & LINE) > 0;
      const isDot = x % 3 === 0 && (y + (x % 2)) % 3 === 0;
      if (list === VISITED) {
        const inside = isDot && own & WISHLIST ? back : visited[shade];
        out[pixel] = isLine ? (isEdge ? edge : line) : inside;
      } else {
        out[pixel] = (isLine ? (x + y) % 2 === 0 : isDot) ? dots : land[shade];
      }
    }
  }
}
