import { useEffect, useEffectEvent } from 'react';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

/** Long enough to read, reach for and change your mind. */
const WAIT = 10_000;

/** A phone app can't hear every tap from one place, so until we build that, it's a timer. */
export function useNextTap(
  since: object | null,
  _outside: RefObject<ComponentRef<typeof View> | null>,
  onTap: () => void,
) {
  const tapped = useEffectEvent(onTap);

  useEffect(() => {
    if (!since) return;
    const timer = setTimeout(tapped, WAIT);
    return () => clearTimeout(timer);
  }, [since]);
}
