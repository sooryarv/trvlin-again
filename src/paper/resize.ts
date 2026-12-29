import { PIXEL } from '@/theme';

/** Sets how many dots a canvas has. The browser enlarges them, so each one stays a sharp square. */
export function resize(canvas: HTMLCanvasElement, width: number, height: number) {
  canvas.width = width;
  canvas.height = height;
  canvas.style.width = `${width * PIXEL}px`;
  canvas.style.height = `${height * PIXEL}px`;
  return canvas.getContext('2d');
}
