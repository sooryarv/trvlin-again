import { useEffect, useEffectEvent } from 'react';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

/** Calls back when someone taps outside something, or starts scrolling. */
export function useTapAway(isOn: boolean, inside: RefObject<ComponentRef<typeof View> | null>, onAway: () => void) {
  const away = useEffectEvent(onAway);

  useEffect(() => {
    if (!isOn) return;
    let timer: ReturnType<typeof setTimeout>;
    const tapped = ({ target }: Event) => {
      // On the website a View is an ordinary element.
      if ((inside.current as unknown as Node | null)?.contains(target as Node)) return;
      // What was tapped goes first, so it can still see that this was open.
      timer = setTimeout(away);
    };
    const scrolled = () => away();
    // On the way down to it, because buttons keep a tap to themselves.
    document.addEventListener('click', tapped, true);
    document.addEventListener('scroll', scrolled, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('click', tapped, true);
      document.removeEventListener('scroll', scrolled, true);
    };
  }, [isOn, inside]);
}
