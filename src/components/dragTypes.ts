import type { ReactNode } from 'react';
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';

import type { Stop } from '@/trips';

import type { Day } from './dayNames';

export type DragListProps = {
  /** Called when a place lands somewhere new. */
  onMove: (stop: Stop, day: Day, position: number) => void;
  /** Told when someone picks a place up, and when it has landed. */
  onDragging?: (isDragging: boolean) => void;
  /** Handles stay hidden while this is false. */
  canDrag?: boolean;
  /** How much of the top of the page is behind something, like a search field that stays in view. */
  covered?: number;
  onLayout?: (event: LayoutChangeEvent) => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

export type DragHandleProps = {
  stop: Stop;
  /** Its row is swiped open, so the handle is halfway across, where people scroll. */
  isOff: boolean;
  /** What the row looks like, for the copy that follows the finger. */
  children: ReactNode;
};
