import './globe.css';

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

import { useColors } from '@/theme';

import { lastBigView } from './createBigGlobe';
import { createGlobe } from './createGlobe';
import type { GlobeHandle, Label } from './createGlobe';
import { placeName } from './placeName';
import type { GlobeProps } from './types';
import { useBorders } from './useBorders';

/** A small pixel-art globe with your trips, your home and your countries on it. */
export function Globe({
  pins,
  countries,
  restOn,
  label: about,
  onOpen,
  goesOn = false,
}: GlobeProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const globe = useRef<GlobeHandle>(null);
  const tag = useRef<HTMLButtonElement>(null);
  /** When a finger last left the globe itself. */
  const leftGlobe = useRef(-Infinity);
  const [label, setLabel] = useState<Label | null>(null);
  const colors = useColors();
  const borders = useBorders(countries.length > 0);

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
  // Borders first, so a country they were waiting for is there to turn to.
  useEffect(() => {
    if (borders) globe.current?.setBorders(borders);
  }, [borders]);
  useEffect(
    () => globe.current?.show({ pins, countries, restOn }),
    [pins, countries, restOn],
  );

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
        aria-label={about}
      />
      {label && (
        <button
          ref={tag}
          type="button"
          disabled={!onOpen}
          aria-label={onOpen && `Open ${label.pin.name}`}
          onPointerDown={() => (leftGlobe.current = -Infinity)}
          onClick={(event) => {
            // A tap that began on the globe was meant for a pin, even if the browser sends it here.
            if (event.timeStamp - leftGlobe.current > 300) onOpen?.(label.pin.id);
          }}
        >
          <span>
            {label.pin.name}
            {onOpen && ' ›'}
          </span>
        </button>
      )}
    </div>
  );
}
