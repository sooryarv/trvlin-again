import { useEffect, useEffectEvent } from 'react';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

/** The phone app doesn't check if it's on the screen yet, so it only waits. */
export function useSeen(
  _thing: RefObject<ComponentRef<typeof View> | null>,
  isOn: boolean,
  wait: number,
  onSeen: () => void,
) {
  const seen = useEffectEvent(onSeen);

  useEffect(() => {
    if (!isOn) return;
    const timer = setTimeout(() => seen(), wait);
    return () => clearTimeout(timer);
  }, [isOn, wait]);
}
