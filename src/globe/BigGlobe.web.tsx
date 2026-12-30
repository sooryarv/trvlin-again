import './globe.css';

import { useEffect, useEffectEvent, useRef } from 'react';

import { useColors } from '@/theme';

import { createBigGlobe } from './createBigGlobe';
import type { BigGlobeHandle } from './createBigGlobe';
import type { BigGlobeProps } from './types';

/** A globe so big that you only see part of it. It hangs from the top of what it's in. */
export function BigGlobe({ isTurning, isClose = false }: BigGlobeProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const globe = useRef<BigGlobeHandle>(null);
  const colors = useColors();

  // Reads the newest colours without starting the globe again when they change.
  const opening = useEffectEvent(() => colors);

  useEffect(() => {
    if (!canvas.current) return;
    globe.current = createBigGlobe(canvas.current, opening());
    return () => globe.current?.remove();
  }, []);

  useEffect(() => globe.current?.setColors(colors), [colors]);
  useEffect(() => globe.current?.setTurning(isTurning), [isTurning]);

  // It's a picture. The words beside it say everything.
  return (
    <div aria-hidden className={isClose ? 'big-globe is-close' : 'big-globe'}>
      <canvas ref={canvas} />
    </div>
  );
}
