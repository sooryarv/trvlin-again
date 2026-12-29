import './paper.css';

import { useEffect, useEffectEvent, useRef } from 'react';
import type { RefObject } from 'react';

import { PIXEL, useColors } from '@/theme';
import type { Colors } from '@/theme';

import {
  COMPASS_SIZE,
  drawTrail,
  paintCompass,
  paintMapTile,
  paintParchment,
  toDots,
} from './drawPaper';
import { measurePage } from './measurePage';
import { TILE } from './noise';
import { layTrail } from './trail';

/** Once a page changes, the trail waits this long for it to settle, in milliseconds. */
const SETTLE = 200;

type Picture = ReturnType<typeof paintParchment>;

/** Sets how many dots a canvas has. The browser enlarges them, so each one stays a sharp square. */
function resize(canvas: HTMLCanvasElement, width: number, height: number) {
  canvas.width = width;
  canvas.height = height;
  canvas.style.width = `${width * PIXEL}px`;
  canvas.style.height = `${height * PIXEL}px`;
  return canvas.getContext('2d');
}

/** Keeps a picture the size of the element around it, and paints it again when that changes. */
function usePicture(paint: (canvas: HTMLCanvasElement, width: number, height: number) => void) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const colors = useColors();
  const draw = useEffectEvent((width: number, height: number) => {
    if (canvas.current && width && height) paint(canvas.current, width, height);
  });

  useEffect(() => {
    const frame = canvas.current?.parentElement;
    if (!frame) return;
    const resizing = new ResizeObserver(() => draw(frame.clientWidth, frame.clientHeight));
    resizing.observe(frame);
    return () => resizing.disconnect();
  }, [colors]);
  return canvas;
}

function show(canvas: HTMLCanvasElement, picture: Picture, width: number, height: number) {
  resize(canvas, width, height)?.putImageData(new ImageData(picture, width, height), 0, 0);
}

/** The sheet of paper behind a whole screen. It stays where it is while the page scrolls. */
export function Parchment() {
  const { paper } = useColors();
  const canvas = usePicture((element, width, height) => {
    const [across, down] = [toDots(width), toDots(height)];
    show(element, paintParchment(across, down, paper), across, down);
  });
  return <canvas ref={canvas} aria-hidden className="parchment" />;
}

/** The compass around the globe. Put it right before the globe, in the same view. */
export function Compass() {
  const { paper } = useColors();
  const canvas = usePicture((element, width) => {
    const size = toDots((width * COMPASS_SIZE) / 2) * 2;
    show(element, paintCompass(size, paper), size, size);
  });
  return <canvas ref={canvas} aria-hidden className="compass" />;
}

/** The map only has to be painted once in light mode and once in dark mode. */
const tiles = new Map<Colors['paper'], string>();

function mapTile(colors: Colors['paper']) {
  const known = tiles.get(colors);
  if (known) return known;
  const canvas = document.createElement('canvas');
  show(canvas, paintMapTile(colors), TILE, TILE);
  const tile = `url(${canvas.toDataURL()})`;
  tiles.set(colors, tile);
  return tile;
}

/** What's drawn on the paper. Put it first in a page that scrolls, so it moves with the page. */
export function TreasureMap({ hasTrail }: { hasTrail: boolean }) {
  const { paper } = useColors();
  const map = useRef<HTMLDivElement>(null);
  const trail = useRef<HTMLCanvasElement>(null);
  useTrail(trail);

  useEffect(() => {
    if (map.current) map.current.style.backgroundImage = mapTile(paper);
  }, [paper]);

  return (
    <>
      <div
        ref={map}
        aria-hidden
        className="treasure-map"
        style={{ backgroundSize: TILE * PIXEL }}
      />
      {hasTrail && <canvas ref={trail} aria-hidden className="treasure-trail" />}
    </>
  );
}

/** Lays the trail, and lays it again when something on the page moves. */
function useTrail(canvas: RefObject<HTMLCanvasElement | null>) {
  const { paper } = useColors();
  const drawn = useRef('');
  const settling = useRef<ReturnType<typeof setTimeout>>(undefined);
  const watching = useRef<{ observer: ResizeObserver; seen: WeakSet<Element> }>(undefined);

  const draw = useEffectEvent(() => {
    const page = canvas.current?.parentElement;
    if (!canvas.current || !page || !page.clientWidth) return;
    for (const card of page.querySelectorAll('[data-paper]')) {
      if (watching.current?.seen.has(card)) continue;
      watching.current?.seen.add(card);
      watching.current?.observer.observe(card);
    }
    const measured = measurePage(page);
    const next = JSON.stringify([measured, paper.trail]);
    if (next === drawn.current) return;
    drawn.current = next;
    const brush = resize(canvas.current, toDots(measured.width), toDots(measured.height));
    if (brush) drawTrail(brush, layTrail(measured), paper);
  });

  const settle = useEffectEvent(() => {
    clearTimeout(settling.current);
    settling.current = setTimeout(() => draw(), SETTLE);
  });

  useEffect(() => {
    const page = canvas.current?.parentElement;
    if (!page) return;
    // The first time there's nothing to wait for.
    const observer = new ResizeObserver(() => (drawn.current ? settle() : draw()));
    watching.current = { observer, seen: new WeakSet() };
    observer.observe(page);
    return () => {
      observer.disconnect();
      clearTimeout(settling.current);
      drawn.current = '';
    };
  }, [canvas]);

  // A page that draws itself again may have moved something without changing size.
  useEffect(() => settle());
}
