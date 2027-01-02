import './globe.css';

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';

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
  onGrow,
  goesOn = false,
}: GlobeProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const globe = useRef<GlobeHandle>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const [label, setLabel] = useState<Label | null>(null);
  const colors = useColors();
  const borders = useBorders(countries.length > 0);

  // These read the newest props without starting the globe again when they change.
  const canGrow = useEffectEvent(() => onGrow !== undefined);
  const grow = useEffectEvent(() => onGrow?.());
  const opening = useEffectEvent(() => ({ colors, from: goesOn ? lastBigView() : null }));

  useEffect(() => {
    if (!canvas.current) return;
    globe.current = createGlobe(canvas.current, {
      ...opening(),
      onLabel: setLabel,
      canGrow: () => canGrow(),
      onGrow: () => grow(),
    });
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

  function growByKey(event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    globe.current?.grow();
  }

  return (
    <div
      className="globe"
      style={{ '--ink': colors.text, '--paper': colors.card } as CSSProperties}
    >
      <canvas
        ref={canvas}
        // Everything on it is also in the list below, so VoiceOver users miss nothing.
        aria-label={about}
        {...(onGrow ? { role: 'button', tabIndex: 0, onKeyDown: growByKey } : { role: 'img' })}
      />
      {label && (
        <span ref={tag} className="name">
          <span>{label.pin.name}</span>
        </span>
      )}
    </div>
  );
}
