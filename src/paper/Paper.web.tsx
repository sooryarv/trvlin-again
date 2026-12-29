import './paper.css';

import { useEffect, useEffectEvent, useRef } from 'react';

import { PIXEL, useColors } from '@/theme';
import type { Colors } from '@/theme';

import { createTrail } from './createTrail';
import type { TrailHandle } from './createTrail';
import { COMPASS_SIZE, paintCompass, paintMapTile, paintParchment, toDots } from './drawPaper';
import { TILE } from './noise';
import { resize } from './resize';

type Picture = ReturnType<typeof paintParchment>;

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
      {hasTrail && <Trail />}
    </>
  );
}

/** The dashed trail. It draws itself as you scroll and finds a new way when the page changes. */
function Trail() {
  const { paper } = useColors();
  const canvas = useRef<HTMLCanvasElement>(null);
  const trail = useRef<TrailHandle>(null);

  // Reads the newest colours without starting the trail again when they change.
  const opening = useEffectEvent(() => paper);

  useEffect(() => {
    if (!canvas.current) return;
    trail.current = createTrail(canvas.current, opening());
    return () => trail.current?.remove();
  }, []);

  useEffect(() => trail.current?.setColors(paper), [paper]);
  // A page that draws itself again may have moved something without changing size.
  useEffect(() => trail.current?.settle());

  return <canvas ref={canvas} aria-hidden className="treasure-trail" />;
}
