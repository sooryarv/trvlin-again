import { useEffect, useState } from 'react';

type Spot = { element: HTMLElement; hadRing: boolean };

/** What was tapped before a box opened. One box can open the next, like a menu and Rename. */
let opener: Spot | null = null;

/**
 * Once a box closes, VoiceOver and keyboards are back on what opened it. A box that starts
 * in a text field needs this, because the field takes over before the box can look.
 */
export function useFocusBack() {
  const [spot] = useState(() => {
    const element = document.activeElement;
    if (element instanceof HTMLElement && !element.closest('[role=dialog]')) {
      opener = { element, hadRing: element.matches(':focus-visible') };
    }
    return opener;
  });

  useEffect(
    () => () => {
      // Unless another box has just opened.
      if (!spot || document.activeElement?.closest('[role=dialog]')) return;
      // Coming back to a text field would bring up the keyboard, and nobody asked for that.
      if (spot.element instanceof HTMLInputElement) return;
      // If nothing was tapped, start at the title, like a new page does.
      const title = spot.element === document.body && document.querySelector<HTMLElement>('h1');
      const back = title || spot.element;
      back.focus({ preventScroll: true, focusVisible: spot.hadRing });
    },
    [spot],
  );
}
