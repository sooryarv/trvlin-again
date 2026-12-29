import { useEffect, useEffectEvent } from 'react';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

/** Calls back when someone taps outside something, or starts scrolling. */
export function useTapAway(isOn: boolean, inside: RefObject<ComponentRef<typeof View> | null>, onAway: () => void) {
  const away = useEffectEvent(onAway);

  useEffect(() => {
    if (!isOn) return;
    const tapped = ({ target }: Event) => {
      // On the website a View is an ordinary element.
      if (!(inside.current as unknown as Node | null)?.contains(target as Node)) away();
    };
    const scrolled = () => away();
    document.addEventListener('click', tapped);
    document.addEventListener('scroll', scrolled, true);
    return () => {
      document.removeEventListener('click', tapped);
      document.removeEventListener('scroll', scrolled, true);
    };
  }, [isOn, inside]);
}
