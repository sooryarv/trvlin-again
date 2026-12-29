import { useEffectEvent, useLayoutEffect } from 'react';

import type { PassParts } from './useTear';
import { STAMP_LANDS } from './useTicketMoment';

/** The paper gives way first, and then the stub falls. In milliseconds, like everything here. */
const CRACK = 280;
const FALL = 640;
/** How long the stamp is in the air, and how long it takes to settle after it hits. */
const DROP = 170;
const SETTLE = 200;
/** With Reduce Motion there's only a fade. */
const FADE = 300;

const TILT = 'rotate(-9deg)';

/**
 * Tears the stub off a pass and stamps it. The page already shows how it ends, so this only
 * plays what comes before, and nothing is lost if it never runs.
 */
export function useTear({ pass, stub, stamp }: PassParts, isTorn: boolean, isStacked: boolean) {
  const play = useEffectEvent(() => {
    // On the website a View is an ordinary element.
    const [paper, piece, mark] = [pass, stub, stamp].map((part) => part.current as Element | null);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      piece?.animate([{ opacity: 1 }, { opacity: 0 }], FADE);
      mark?.animate([{ opacity: 0 }, { opacity: 1 }], FADE);
      return;
    }

    // It opens at one end of the line first: at the top, or on the left if the stub is below.
    const [corner, open, fallen] = isStacked
      ? ['100% 0', 'rotate(-3deg)', 'translate(-14px, 90px) rotate(-13deg)']
      : ['0 100%', 'rotate(7deg)', 'translate(26px, 96px) rotate(28deg)'];
    piece?.animate(
      [
        { transform: 'none', opacity: 1, transformOrigin: corner, easing: 'ease-out' },
        {
          transform: open,
          opacity: 1,
          transformOrigin: corner,
          offset: CRACK / (CRACK + FALL),
          easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)',
        },
        { opacity: 1, offset: 0.7 },
        { transform: fallen, opacity: 0, transformOrigin: corner },
      ],
      CRACK + FALL,
    );
    mark?.animate(
      [
        { transform: `${TILT} scale(2.6)`, opacity: 0, easing: 'ease-in' },
        { transform: `${TILT} scale(1)`, opacity: 1, offset: DROP / (DROP + SETTLE) },
        { transform: `${TILT} scale(0.92)`, opacity: 1, offset: 0.7 },
        { transform: `${TILT} scale(1)`, opacity: 1 },
      ],
      { delay: STAMP_LANDS - DROP, duration: DROP + SETTLE, fill: 'backwards' },
    );
    // The pass feels the hit.
    paper?.animate(
      [{ transform: 'none' }, { transform: 'translateY(3px) scale(0.99)' }, { transform: 'none' }],
      { delay: STAMP_LANDS, duration: SETTLE },
    );
  });

  // Before the page shows, so the end never flashes by first.
  useLayoutEffect(() => {
    if (isTorn) play();
  }, [isTorn]);
}
