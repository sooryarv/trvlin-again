import './globe.css';

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

import { useColors } from '@/theme';

import { lastBigView } from './createBigGlobe';
import { createGlobe } from './createGlobe';
import type { GlobeHandle, Label } from './createGlobe';
import { placeName } from './placeName';
import type { GlobeProps } from './types';

/** A small pixel-art globe with a pin for each trip. */
export function Globe({ pins, restOn, onOpen, goesOn = false }: GlobeProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const globe = useRef<GlobeHandle>(null);
  const tag = useRef<HTMLButtonElement>(null);
  /** When a finger last left the globe itself. */
  const leftGlobe = useRef(-Infinity);
  const [label, setLabel] = useState<Label | null>(null);
  const colors = useColors();

  // Reads the newest colours without starting the globe again when they change.
  const opening = useEffectEvent(() => ({
    colors,
    from: goesOn ? lastBigView() : null,
    onLabel: setLabel,
  }));

  useEffect(() => {
    if (!canvas.current) return;
    globe.current = createGlobe(canvas.current, opening());
    return () => globe.current?.remove();
  }, []);

  useEffect(() => globe.current?.setColors(colors), [colors]);
  useEffect(() => globe.current?.show(pins, restOn), [pins, restOn]);

  useLayoutEffect(() => {
    if (!label || !tag.current || !canvas.current) return;
    const { offsetWidth } = tag.current;
    const { x, y } = placeName(label, label.others, offsetWidth, canvas.current.clientWidth);
    tag.current.style.transform = `translate(${x}px, ${y}px)`;
  }, [label]);

  return (
    <div
      className="globe"
      style={{ '--ink': colors.text, '--paper': colors.card } as CSSProperties}
    >
      <canvas
        ref={canvas}
        onPointerUp={(event) => (leftGlobe.current = event.timeStamp)}
        role="img"
        // Everything on it is also in the list below, so VoiceOver users miss nothing.
        aria-label={`Globe with ${pins.length === 1 ? '1 trip' : `${pins.length} trips`} on it`}
      />
      {label && (
        <button
          ref={tag}
          type="button"
          aria-label={`Open ${label.pin.name}`}
          onPointerDown={() => (leftGlobe.current = -Infinity)}
          onClick={(event) => {
            // A tap that began on the globe was meant for a pin, even if the browser sends it here.
            if (event.timeStamp - leftGlobe.current > 300) onOpen(label.pin.id);
          }}
        >
          <span>{label.pin.name} ›</span>
        </button>
      )}
    </div>
  );
}
