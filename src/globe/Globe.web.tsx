import './globe.css';

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

import { useColors } from '@/theme';

import { createGlobe } from './createGlobe';
import type { GlobeHandle } from './createGlobe';
import type { PlacedPin } from './drawGlobe';
import type { GlobeProps } from './types';

/** A small pixel-art globe with a pin for each trip. */
export function Globe({ pins, restOn, onOpen }: GlobeProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const globe = useRef<GlobeHandle>(null);
  const tag = useRef<HTMLButtonElement>(null);
  const [label, setLabel] = useState<PlacedPin | null>(null);
  const colors = useColors();

  // Reads the newest colours without starting the globe again when they change.
  const opening = useEffectEvent(() => ({ colors, onLabel: setLabel }));

  useEffect(() => {
    if (!canvas.current) return;
    globe.current = createGlobe(canvas.current, opening());
    return () => globe.current?.remove();
  }, []);

  useEffect(() => globe.current?.setColors(colors), [colors]);
  useEffect(() => globe.current?.show(pins, restOn), [pins, restOn]);

  // Sits above the pin, or below it near the top, and never past the sides.
  useLayoutEffect(() => {
    if (!label || !tag.current || !canvas.current) return;
    const { offsetWidth: width } = tag.current;
    const x = Math.max(0, Math.min(canvas.current.clientWidth - width, label.x - width / 2));
    const y = label.y > 58 ? label.y - 54 : label.y + 10;
    tag.current.style.transform = `translate(${x}px, ${y}px)`;
  }, [label]);

  return (
    <div
      className="globe"
      style={{ '--ink': colors.text, '--paper': colors.card } as CSSProperties}
    >
      <canvas
        ref={canvas}
        role="img"
        // Everything on it is also in the list below, so VoiceOver users miss nothing.
        aria-label={`Globe with ${pins.length === 1 ? '1 trip' : `${pins.length} trips`} on it`}
      />
      {label && (
        <button
          ref={tag}
          type="button"
          aria-label={`Open ${label.pin.name}`}
          onClick={() => onOpen(label.pin.id)}
        >
          <span>{label.pin.name} ›</span>
        </button>
      )}
    </div>
  );
}
