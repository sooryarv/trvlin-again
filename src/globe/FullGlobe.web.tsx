import './globe.css';

import { useEffect, useEffectEvent, useImperativeHandle, useRef } from 'react';
import type { CSSProperties } from 'react';

import { useColors } from '@/theme';

import { createFullGlobe } from './createFullGlobe';
import type { FullGlobeControls } from './createFullGlobe';
import type { FullGlobeProps } from './types';
import { useBorders } from './useBorders';

/** A globe that fills the space it's given. Turn it, pinch it, or tap a country to get closer. */
export function FullGlobe({
  pins,
  countries,
  restOn,
  label,
  picked,
  onPick,
  onNear,
  coveredTop,
  covered,
  isLeaving,
  onLeft,
  children,
  ref,
}: FullGlobeProps) {
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const names = useRef<HTMLDivElement>(null);
  const globe = useRef<FullGlobeControls>(null);
  const colors = useColors();
  const borders = useBorders(true);

  // These read the newest props without starting the globe again when they change.
  const pick = useEffectEvent(onPick);
  const near = useEffectEvent(onNear);
  const left = useEffectEvent(onLeft);
  const opening = useEffectEvent(() => colors);

  useEffect(() => {
    if (!frame.current || !canvas.current || !names.current) return;
    globe.current = createFullGlobe(frame.current, canvas.current, names.current, {
      colors: opening(),
      onPick: (next) => pick(next),
      onNear: (isNear) => near(isNear),
    });
    return () => globe.current?.remove();
  }, []);

  useEffect(() => globe.current?.setColors(colors), [colors]);
  useEffect(() => {
    if (borders) globe.current?.setBorders(borders);
  }, [borders]);
  useEffect(() => globe.current?.show({ pins, countries, restOn }), [pins, countries, restOn]);
  useEffect(() => {
    if (covered !== null) globe.current?.setCovered(coveredTop, covered);
  }, [coveredTop, covered]);
  useEffect(() => globe.current?.pick(picked), [picked]);
  useEffect(() => {
    if (!isLeaving) return;
    if (globe.current) globe.current.close(() => left());
    else left();
  }, [isLeaving]);

  useImperativeHandle(ref, () => ({
    zoom: (by) => globe.current?.zoom(by),
    showAll: () => globe.current?.showAll(),
  }));

  return (
    <div
      ref={frame}
      className="full-globe"
      style={{ '--ink': colors.text, '--paper': colors.card } as CSSProperties}
    >
      <canvas
        ref={canvas}
        role="application"
        tabIndex={0}
        aria-label={label}
        aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown + -"
      />
      {/* Everything that has a name here is also in the list on the card. */}
      <div ref={names} aria-hidden className="names" />
      {children}
    </div>
  );
}
