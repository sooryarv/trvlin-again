/** From the first pin setting off to the last one lying still, in milliseconds. */
const ALL = 800;
/** One pin's fall, with a little squash and hop when it touches down. */
const EACH = ALL * 0.6;

/** How long each pin waits before it falls. However many there are, the last one is down in time. */
export function waits(pins: number): number[] {
  const gap = pins > 1 ? (ALL - EACH) / (pins - 1) : 0;
  return Array.from({ length: pins }, (_, index) => index * gap);
}

/**
 * Drops a day's pins onto the map in the order you visit them. They're out of sight until
 * you call `start`. With Reduce Motion they're simply there.
 */
export function landPins(pins: HTMLElement[]): { start: () => void } {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return { start: () => {} };

  const falls = waits(pins.length).map((delay, index) => {
    const fall = pins[index].firstElementChild!.animate(
      [
        {
          transform: 'translateY(-28px) scale(0.94, 1.1)',
          opacity: 0,
          easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)',
        },
        { transform: 'scale(1.16, 0.84)', opacity: 1, offset: 0.45, easing: 'ease-out' },
        { transform: 'translateY(-2px) scale(0.95, 1.05)', opacity: 1, offset: 0.72 },
        { transform: 'none', opacity: 1 },
      ].map((step) => ({ ...step, transformOrigin: '50% 100%' })),
      { delay, duration: EACH, fill: 'backwards' },
    );
    fall.pause();
    return fall;
  });
  return { start: () => falls.forEach((fall) => fall.play()) };
}
