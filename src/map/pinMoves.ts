/** From the first pin setting off to the last one lying still, in milliseconds. */
const ALL = 800;
/** One pin's fall or hop, with a little squash when it touches down. */
export const EACH = ALL * 0.6;

/** How long each pin waits before it moves. However many there are, the last one is down in time. */
export function waits(pins: number): number[] {
  const gap = pins > 1 ? (ALL - EACH) / (pins - 1) : 0;
  return Array.from({ length: pins }, (_, index) => index * gap);
}

/**
 * What happened between two lists of the same day: which stops are new, and which changed
 * places. When two neighbours swap, nobody can tell which of them was moved, so it's both.
 */
export function changesIn(before: string[], after: string[]) {
  const stayed = before.filter((id) => after.includes(id));
  const now = after.filter((id) => before.includes(id));
  const without = (ids: string[], id: string) => ids.filter((other) => other !== id).join();
  return {
    isOtherDay: stayed.length === 0,
    arrived: after.filter((id) => !before.includes(id)),
    moved:
      stayed.join() === now.join()
        ? []
        : now.filter((id) => without(stayed, id) === without(now, id)),
  };
}

export const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

type Moving = { start: () => void };

/**
 * Drops pins onto the map, one after another. They're out of sight until you call `start`.
 * With Reduce Motion they're simply there.
 */
export function landPins(pins: HTMLElement[]): Moving {
  return play(pins, [
    {
      transform: 'translateY(-28px) scale(0.94, 1.1)',
      opacity: 0,
      easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)',
    },
    { transform: 'scale(1.16, 0.84)', opacity: 1, offset: 0.45, easing: 'ease-out' },
    { transform: 'translateY(-2px) scale(0.95, 1.05)', opacity: 1, offset: 0.72 },
    { transform: 'none', opacity: 1 },
  ]);
}

/** A little hop for pins that are on the map already, to show which ones changed places. */
export function hopPins(pins: HTMLElement[]): Moving {
  return play(pins, [
    { transform: 'none', easing: 'ease-out' },
    { transform: 'scale(1.1, 0.88)', offset: 0.16, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
    {
      transform: 'translateY(-16px) scale(0.95, 1.07)',
      offset: 0.48,
      easing: 'cubic-bezier(0.6, 0, 0.9, 0.6)',
    },
    { transform: 'scale(1.12, 0.88)', offset: 0.78, easing: 'ease-out' },
    { transform: 'none' },
  ]);
}

function play(pins: HTMLElement[], steps: Keyframe[]): Moving {
  if (prefersStill()) return { start: () => {} };

  const turns = waits(pins.length).map((delay, index) => {
    const turn = pins[index].firstElementChild!.animate(
      steps.map((step) => ({ ...step, transformOrigin: '50% 100%' })),
      { delay, duration: EACH, fill: 'backwards' },
    );
    turn.pause();
    return turn;
  });
  return { start: () => turns.forEach((turn) => turn.play()) };
}

/** How many big pixels a dot on the small map is off the ground, partway through its hop. */
export function hopHeight(part: number): number {
  if (part <= 0 || part >= 1) return 0;
  // One hop, and then a small bounce.
  const [height, along] = part < 0.7 ? [6, part / 0.7] : [2, (part - 0.7) / 0.3];
  return Math.round(height * Math.sin(Math.PI * along));
}
