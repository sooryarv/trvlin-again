import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

export type Part = RefObject<ComponentRef<typeof View> | null>;

/** Switches off everything in a part of a page for a while. The phone app will need its own way to. */
export function useInert(_part: Part, _isOff: boolean) {}
