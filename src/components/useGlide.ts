import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

/** In the phone app, what's below just moves. The website uses `useGlide.web.ts`. */
export function useGlide(_part: RefObject<ComponentRef<typeof View> | null>): () => void {
  return () => {};
}
