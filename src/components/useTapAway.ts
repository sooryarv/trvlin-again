import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

/** The phone app will use Apple's own swipe actions, which do this by themselves. */
export function useTapAway(_isOn: boolean, _inside: RefObject<ComponentRef<typeof View> | null>, _onAway: () => void) {}
