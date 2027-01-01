import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

export type Spot = RefObject<ComponentRef<typeof View> | null>;

/** Moves VoiceOver to something that just appeared. The phone app will need its own way to. */
export function focusHere(_spot: Spot) {}
