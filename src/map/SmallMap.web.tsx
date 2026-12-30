import { useEffect, useEffectEvent, useRef } from 'react';

import { useColors } from '@/theme';

import { createSmallMap } from './createSmallMap';
import type { SmallMapHandle } from './createSmallMap';
import { registerSmallMap } from './openAndClose';
import { SMALL_MAP } from './smallMapSize';
import type { SmallMapProps } from './types';

const NONE: string[] = [];

/** A small pixel-art map of some places. It's only a picture, so put it inside a button to open it. */
export function SmallMap({ stops, isTrail, newIds = NONE }: SmallMapProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hidden = useRef<HTMLDivElement>(null);
  const map = useRef<SmallMapHandle>(null);
  const colors = useColors();

  // Reads the newest props without starting over when they change.
  const start = useEffectEvent(() => {
    if (!canvas.current || !hidden.current) return;
    map.current = createSmallMap(canvas.current, hidden.current, colors);
    if (map.current) return registerSmallMap(canvas.current, map.current);
  });

  // This one comes first, so the ones below have a map to talk to.
  useEffect(() => {
    const leavePage = start();
    return () => {
      leavePage?.();
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => map.current?.setColors(colors), [colors]);
  useEffect(() => map.current?.show(stops, isTrail, newIds), [stops, isTrail, newIds]);

  return (
    <div style={{ position: 'relative', ...SMALL_MAP, background: colors.pixelMap.land }}>
      <div ref={hidden} style={{ position: 'absolute', inset: 0, visibility: 'hidden' }} />
      <canvas
        ref={canvas}
        style={{
          position: 'relative',
          display: 'block',
          ...SMALL_MAP,
          imageRendering: 'pixelated',
        }}
      />
    </div>
  );
}
