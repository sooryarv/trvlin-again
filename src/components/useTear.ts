import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

type Part = RefObject<ComponentRef<typeof View> | null>;
export type PassParts = { pass: Part; stub: Part; stamp: Part };

/** In the phone app the pass is simply torn and stamped, until we animate it there too. */
export function useTear(_parts: PassParts, _isTorn: boolean, _isStacked: boolean) {}
