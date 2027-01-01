import type { Spot } from './focusHere';

/** Moves VoiceOver and keyboards to something that just appeared, without scrolling to it. */
export function focusHere(spot: Spot) {
  // On the website a View is an ordinary element.
  (spot.current as unknown as HTMLElement | null)?.focus({ preventScroll: true });
}
