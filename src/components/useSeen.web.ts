import { useEffect, useEffectEvent } from 'react';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

/** Someone has to see at least this much of it. */
const ENOUGH = 0.7;

/** Calls back once something has been on the screen for a while without leaving it. */
export function useSeen(
  thing: RefObject<ComponentRef<typeof View> | null>,
  isOn: boolean,
  wait: number,
  onSeen: () => void,
) {
  const seen = useEffectEvent(onSeen);

  useEffect(() => {
    if (!isOn || !thing.current) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const looking = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (entry.intersectionRatio >= ENOUGH) timer = setTimeout(() => seen(), wait);
      },
      { threshold: ENOUGH },
    );
    // On the website a View is an ordinary element.
    looking.observe(thing.current as unknown as Element);
    return () => {
      looking.disconnect();
      clearTimeout(timer);
    };
  }, [thing, isOn, wait]);
}
