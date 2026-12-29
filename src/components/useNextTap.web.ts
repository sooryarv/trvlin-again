import { useEffect, useEffectEvent } from 'react';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

/** The tap or drag that started this can still end in a click, and that one doesn't count. */
const SAME_TAP = 300;

/**
 * Calls back at the next tap outside something. Scrolling isn't a tap. VoiceOver and
 * keyboards count too, because opening something with them is also a click.
 * It starts over whenever `since` changes, and is off while that's null.
 */
export function useNextTap(
  since: object | null,
  outside: RefObject<ComponentRef<typeof View> | null>,
  onTap: () => void,
) {
  const tapped = useEffectEvent(onTap);

  useEffect(() => {
    if (!since) return;
    const start = performance.now();
    const clicked = ({ target, timeStamp }: Event) => {
      // On the website a View is an ordinary element.
      const isInside = (outside.current as unknown as Node | null)?.contains(target as Node);
      if (!isInside && timeStamp - start > SAME_TAP) tapped();
    };
    // Before anyone else hears it, because some buttons keep a tap to themselves.
    document.addEventListener('click', clicked, true);
    return () => document.removeEventListener('click', clicked, true);
  }, [since, outside]);
}
