import { useEffect, useRef, useState } from 'react';
import type { ComponentRef, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { GestureResponderEvent, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MIN_TOUCH, spacing, useColors } from '@/theme';

import { restingSize, sheetHeights } from './sheetHeights';
import type { SheetSize } from './sheetHeights';
import { useInert } from './useInert';
import { useReduceMotion } from './useReduceMotion';

type Props = {
  size: SheetSize;
  onResize: (size: SheetSize) => void;
  /** Told how much of the screen the sheet covers each time it comes to rest, and the least it can. */
  onSettle: (height: number, smallest: number) => void;
  /** Slides out of sight, because it or the screen is about to go. */
  isLeaving?: boolean;
  /** How much of its content shows at the smallest size. With none, only the header is left. */
  peek?: number;
  /** How much of the screen it covers at half height, if that isn't half. */
  share?: number;
  /** How much of its content has to show at half height, even if that takes more of the screen. */
  least?: number;
  /** Keeps it from getting smaller than half height. */
  staysUp?: boolean;
  /** What VoiceOver calls the bar that resizes it, at each size. */
  labels?: Record<SheetSize, string>;
  /** Stays at the top. Dragging it, or tapping the bar above it, resizes the sheet. */
  header: ReactNode;
  children: ReactNode;
};

/** How much of the content shows at the smallest size, as a hint that there's more. */
const PEEK = 126;
/** How much more shows at half height, however short the screen is. */
const MORE = 100;
/** Always left clear at the top, for the back button and a glimpse of the map. */
const CLEAR_ABOVE = 96;
/** A finger that moves less than this is a tap. */
const SLOP = 6;

const NEXT: Record<SheetSize, SheetSize> = { small: 'half', half: 'tall', tall: 'small' };
const LABELS: Record<SheetSize, string> = {
  small: 'Show the whole trip',
  half: 'Make the list taller',
  tall: 'Make the list small',
};

type Drag = { x: number; y: number; height: number; lastY: number; time: number; speed: number };

/**
 * A pane that comes up from the bottom and rests at three heights, like the one
 * in Apple Maps. The screen behind it still works. The content scrolls by itself,
 * so at half height you can read all of it and still see what's behind.
 */
export function Sheet({
  size,
  onResize,
  onSettle,
  isLeaving = false,
  peek = PEEK,
  share,
  least = PEEK + MORE,
  staysUp = false,
  labels = LABELS,
  header,
  children,
}: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const [room, setRoom] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [dragged, setDragged] = useState<number | null>(null);
  /** The height right now, even halfway through moving. */
  const shown = useRef(0);
  const drag = useRef<Drag | null>(null);
  /** Letting go of a mouse also counts as a click, which would resize it a second time. */
  const justDragged = useRef(false);

  const isMeasured = room > 0 && headerHeight > 0;
  const small = headerHeight + peek + insets.bottom;
  const half = headerHeight + least + insets.bottom;
  const all = sheetHeights(room, small, insets.top + CLEAR_ABOVE, share, half);
  const heights = staysUp ? { ...all, small: all.half } : all;
  const resting = heights[size];
  // On a phone on its side, half is already as tall as it gets.
  const step = heights.half < heights.tall || size === 'small' ? size : 'tall';

  const content = useRef<ComponentRef<typeof View>>(null);
  useInert(content, size === 'small' && peek === 0);

  const canResize = !staysUp || heights.half < heights.tall;

  function resize(to: SheetSize) {
    onResize(staysUp && to === 'small' ? 'half' : to);
  }

  useEffect(() => {
    if (isMeasured) onSettle(resting, heights.small);
  }, [isMeasured, resting, heights.small, onSettle]);

  function follow({ nativeEvent: { pageY, timestamp } }: GestureResponderEvent) {
    const from = drag.current;
    if (!from) return;
    const time = Math.max(1, timestamp - from.time);
    from.speed = from.speed * 0.4 + ((from.lastY - pageY) / time) * 0.6;
    from.lastY = pageY;
    from.time = timestamp;
    setDragged(Math.min(heights.tall, Math.max(heights.small, from.height + from.y - pageY)));
  }

  function letGo({ nativeEvent: { timestamp } }: GestureResponderEvent) {
    const from = drag.current;
    drag.current = null;
    if (!from || dragged === null) return;
    // Holding still before letting go means "leave it here", not a flick.
    const speed = timestamp - from.time < 80 ? from.speed : 0;
    setDragged(null);
    justDragged.current = true;
    setTimeout(() => (justDragged.current = false), 50);
    resize(restingSize(dragged, speed, heights));
  }

  const dragging = {
    // Notes where a touch began, and leaves taps to the buttons.
    onStartShouldSetResponderCapture: ({ nativeEvent }: GestureResponderEvent) => {
      const { pageX: x, pageY: y, timestamp: time } = nativeEvent;
      drag.current = { x, y, height: shown.current, lastY: y, time, speed: 0 };
      return false;
    },
    onMoveShouldSetResponder: ({ nativeEvent: { pageX, pageY } }: GestureResponderEvent) => {
      if (!drag.current) return false;
      const down = Math.abs(pageY - drag.current.y);
      return down > SLOP && down > Math.abs(pageX - drag.current.x);
    },
    onResponderMove: follow,
    onResponderRelease: letGo,
    onResponderTerminate: letGo,
    onResponderTerminationRequest: () => false,
  };

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.room]}
      onLayout={({ nativeEvent }) => setRoom(nativeEvent.layout.height)}
    >
      <View
        onLayout={({ nativeEvent }) => (shown.current = nativeEvent.layout.height)}
        style={[
          styles.sheet,
          { backgroundColor: colors.background, borderColor: colors.line },
          { height: isMeasured ? (dragged ?? resting) : 0 },
          { transform: [{ translateY: isLeaving ? resting : 0 }] },
          isMeasured && dragged === null && !reduceMotion && styles.glides,
        ]}
      >
        <View
          {...dragging}
          onLayout={({ nativeEvent }) => setHeaderHeight(nativeEvent.layout.height)}
          style={[styles.header, styles.sideways]}
        >
          {canResize ? (
            <Pressable
              role="button"
              aria-label={labels[step]}
              aria-expanded={size !== 'small'}
              onPress={() => {
                if (!justDragged.current) resize(NEXT[step]);
              }}
              style={styles.grabber}
            >
              <View style={[styles.bar, { backgroundColor: colors.secondaryText }]} />
            </Pressable>
          ) : (
            <View style={styles.grabber} />
          )}
          {header}
        </View>
        {/* At the smallest size there's too little to scroll, so the whole pane drags. */}
        <View ref={content} {...(size === 'small' && dragging)} style={styles.content}>
          {children}
        </View>
      </View>
    </View>
  );
}

/** Styles only the website has. The phone app will use Apple's own sheet instead of this one. */
const web = (style: object) => style as ViewStyle;

const styles = StyleSheet.create({
  room: { pointerEvents: 'box-none', alignItems: 'center', justifyContent: 'flex-end' },
  sheet: {
    width: '100%',
    maxWidth: 640,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    boxShadow: '0 -2px 16px rgba(0, 0, 0, 0.18)',
  },
  glides: web({
    transitionProperty: 'height, transform',
    transitionDuration: '300ms',
    transitionTimingFunction: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  }),
  header: { flexShrink: 0 },
  // Sideways scrolls the row of days. Up and down is ours, so the page never moves with it.
  sideways: web({ touchAction: 'pan-x', userSelect: 'none' }),
  // Big enough to tap, by reaching a little above the sheet and behind the header.
  grabber: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    width: 120,
    height: MIN_TOUCH,
    marginTop: -14,
    marginBottom: -spacing.m,
  },
  bar: { width: 36, height: 5, borderRadius: 3, opacity: 0.6 },
  content: { flex: 1, overflow: 'hidden' },
});
