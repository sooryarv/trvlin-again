import { useEffect, useEffectEvent, useRef } from 'react';

import { useColors } from '@/theme';

import type { createSmallMap, SmallMapHandle } from './createSmallMap';
import { rememberSmallMap } from './growSmallMap';
import { loadMapCode } from './loadMapCode';
import { SMALL_MAP } from './smallMapSize';
import type { SmallMapProps } from './types';

/** A small pixel-art map of some places. It's only a picture, so put it inside a button to open it. */
export function SmallMap({ stops, isTrail }: SmallMapProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hidden = useRef<HTMLDivElement>(null);
  const map = useRef<SmallMapHandle>(null);
  const colors = useColors();

  const start = useEffectEvent((create: typeof createSmallMap) => {
    if (!canvas.current || !hidden.current) return;
    map.current = create(canvas.current, hidden.current, colors);
    map.current.show(stops, isTrail);
  });

  useEffect(() => {
    let isGone = false;
    loadMapCode().then(
      (code) => {
        if (!isGone) start(code.createSmallMap);
      },
      () => console.warn('Small map problem: its code didn’t load.'),
    );
    return () => {
      isGone = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => map.current?.setColors(colors), [colors]);
  useEffect(() => map.current?.show(stops, isTrail), [stops, isTrail]);

  /** Before the button around this one opens the full map. */
  function remember() {
    const view = map.current?.view();
    if (canvas.current && view) rememberSmallMap(canvas.current, view);
  }

  return (
    <div
      onClickCapture={remember}
      style={{ position: 'relative', ...SMALL_MAP, background: colors.pixelMap.land }}
    >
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
