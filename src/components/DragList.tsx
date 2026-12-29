import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import type { Stop } from '@/trips';

import type { Day } from './dayNames';
import type { DragHandleProps, DragListProps } from './dragTypes';

/**
 * The phone app will use Apple's own way to reorder a list. The website uses
 * `DragList.web.tsx`. The menu moves places on both.
 */
export function DragList({ onLayout, style, children }: DragListProps) {
  return (
    <View onLayout={onLayout} style={style}>
      {children}
    </View>
  );
}

export function DragHandle(_: DragHandleProps) {
  return null;
}

export function useRoom(_: Day) {
  return {
    before: (_index: number): StyleProp<ViewStyle> => null,
    lifted: (_stop: Stop): StyleProp<ViewStyle> => null,
  };
}

/** How far a handle pushes a row's text to the right. */
export const HANDLE_SPACE = 0;
