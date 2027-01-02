import { useLayoutEffect } from 'react';

import type { Part } from './useInert';

/** On the website a View is an ordinary element. */
const asElement = (part: Part) => part.current as unknown as HTMLElement | null;

/** Switches off everything in a part of a page for a while: taps, the keyboard and VoiceOver. */
export function useInert(part: Part, isOff: boolean) {
  useLayoutEffect(() => {
    const element = asElement(part);
    if (element) element.inert = isOff;
  }, [part, isOff]);
}
