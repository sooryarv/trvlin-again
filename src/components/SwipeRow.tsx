import { useRef, useState } from 'react';
import type { ComponentRef, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { GestureResponderEvent, StyleProp, ViewStyle } from 'react-native';

import { MIN_TOUCH, spacing, text, useColors } from '@/theme';

import { staysOpen } from './staysOpen';
import { useReduceMotion } from './useReduceMotion';
import { useTapAway } from './useTapAway';

export type SwipeAction = {
  label: string;
  /** What VoiceOver reads, because the label alone doesn't say which row it's for. */
  accessibilityLabel: string;
  icon: (props: { color: string }) => ReactNode;
  onPress: () => void;
  isDestructive?: boolean;
};

type Props = {
  /** The last one goes at the outer edge. */
  actions: SwipeAction[];
  isOpen: boolean;
  onSwipe: (isOpen: boolean) => void;
  onPress: () => void;
  /** For a row that opens with a tap as well, so VoiceOver can say so. */
  canTapOpen?: boolean;
  isCurrent?: boolean;
  onLayout?: (height: number) => void;
  /** On the website, notes about the row that other code can find it by. */
  data?: Record<string, string>;
  style?: StyleProp<ViewStyle>;
  /** For the whole row, with the buttons behind it. */
  outerStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** A finger that moves less than this is a tap. */
const SLOP = 8;

type Swipe = { x: number; y: number; shift: number; lastX: number; time: number; speed: number };

/** A row with buttons behind it. Swipe left to see them, as in Apple's own apps. */
export function SwipeRow({
  actions,
  isOpen,
  onSwipe,
  onPress,
  canTapOpen = false,
  isCurrent = false,
  onLayout,
  data,
  style,
  outerStyle,
  children,
}: Props) {
  const colors = useColors();
  const reduceMotion = useReduceMotion();
  const [width, setWidth] = useState(0);
  const [dragged, setDragged] = useState<number | null>(null);
  const row = useRef<ComponentRef<typeof View>>(null);
  const swipe = useRef<Swipe | null>(null);
  /** Letting go of a mouse also counts as a click, which would close it again. */
  const justSwiped = useRef(false);
  useTapAway(isOpen, row, () => onSwipe(false));

  const resting = isOpen ? -width : 0;

  function follow({ nativeEvent: { pageX, timestamp } }: GestureResponderEvent) {
    const from = swipe.current;
    if (!from) return;
    const time = Math.max(1, timestamp - from.time);
    from.speed = from.speed * 0.4 + ((pageX - from.lastX) / time) * 0.6;
    from.lastX = pageX;
    from.time = timestamp;
    setDragged(Math.min(0, Math.max(-width, from.shift + pageX - from.x)));
  }

  function letGo({ nativeEvent: { timestamp } }: GestureResponderEvent) {
    const from = swipe.current;
    swipe.current = null;
    if (!from || dragged === null) return;
    // Holding still before letting go means "leave it here", not a flick.
    const speed = timestamp - from.time < 80 ? from.speed : 0;
    setDragged(null);
    justSwiped.current = true;
    setTimeout(() => (justSwiped.current = false), 50);
    onSwipe(staysOpen(dragged, speed, width));
  }

  const swiping = {
    // Notes where a touch began, and leaves taps to the buttons.
    onStartShouldSetResponderCapture: ({ nativeEvent }: GestureResponderEvent) => {
      const { pageX: x, pageY: y, timestamp: time } = nativeEvent;
      swipe.current = { x, y, shift: resting, lastX: x, time, speed: 0 };
      return false;
    },
    // Only sideways, because up and down belongs to the page. A closed row only goes left.
    onMoveShouldSetResponder: ({ nativeEvent: { pageX, pageY } }: GestureResponderEvent) => {
      if (!swipe.current) return false;
      const left = swipe.current.x - pageX;
      const across = isOpen ? Math.abs(left) : left;
      return across > SLOP && across > Math.abs(pageY - swipe.current.y);
    },
    onResponderMove: follow,
    onResponderRelease: letGo,
    onResponderTerminate: letGo,
    onResponderTerminationRequest: () => false,
  };

  return (
    <View
      ref={row}
      {...swiping}
      {...{ dataSet: data }}
      onLayout={({ nativeEvent }) => onLayout?.(nativeEvent.layout.height)}
      style={[styles.row, styles.upAndDown, outerStyle]}
    >
      <View
        style={[
          styles.front,
          { backgroundColor: colors.card },
          { transform: [{ translateX: dragged ?? resting }] },
          dragged === null && !reduceMotion && styles.glides,
        ]}
      >
        <Pressable
          role="button"
          aria-current={isCurrent || undefined}
          aria-expanded={canTapOpen ? isOpen : undefined}
          onPress={() => {
            if (!justSwiped.current) onPress();
          }}
          style={({ pressed }) => [style, pressed && styles.pressed]}
        >
          {children}
        </Pressable>
      </View>
      <View
        aria-hidden={!isOpen}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        style={styles.actions}
      >
        {actions.map(({ label, accessibilityLabel, icon: Icon, onPress: act, isDestructive }) => {
          const color = isDestructive ? colors.onAccent : colors.background;
          return (
            <Pressable
              key={label}
              role="button"
              aria-label={accessibilityLabel}
              // Only reachable with a keyboard while you can see it.
              tabIndex={isOpen ? 0 : -1}
              onPress={() => {
                onSwipe(false);
                act();
              }}
              style={({ pressed }) => [
                styles.action,
                { backgroundColor: isDestructive ? colors.accent : colors.text },
                pressed && styles.pressed,
              ]}
            >
              <Icon color={color} />
              <Text numberOfLines={1} style={[text.footnote, styles.label, { color }]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Styles only the website has. The phone app will use Apple's own swipe actions instead. */
const web = (style: object) => style as ViewStyle;

const styles = StyleSheet.create({
  row: { overflow: 'hidden' },
  // Up and down scrolls as usual. Sideways is ours, so the browser leaves it alone.
  upAndDown: web({ touchAction: 'pan-y', userSelect: 'none' }),
  front: { zIndex: 1 },
  glides: web({
    transitionProperty: 'transform',
    transitionDuration: '250ms',
    transitionTimingFunction: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  }),
  pressed: { opacity: 0.6 },
  actions: { position: 'absolute', top: 0, bottom: 0, right: 0, flexDirection: 'row' },
  action: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minWidth: MIN_TOUCH + spacing.l,
    paddingHorizontal: spacing.s,
  },
  label: { fontWeight: '600' },
});
