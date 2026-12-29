import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ComponentRef, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { GestureResponderEvent, StyleProp, ViewStyle } from 'react-native';

import { MIN_TOUCH, spacing, useColors } from '@/theme';
import type { Stop } from '@/trips';

import { dayFromAddress } from './dayNames';
import type { Day } from './dayNames';
import type { DragHandleProps, DragListProps } from './dragTypes';
import { HandleIcon } from './icons';
import { closest, landings, moveTo } from './landing';
import type { DayRows, Landing } from './landing';
import { useReduceMotion } from './useReduceMotion';

/** The list scrolls by itself when a place is held this close to its top or bottom, in points. */
const EDGE = 64;
/** At most this fast, in points per second. */
const FASTEST = 800;
/** A finger has to go up or down this far to pick a place up, in points. */
const LIFT = 4;
/** How long places take to move apart, and to settle after you let go, in milliseconds. */
const SETTLE = 160;

type Drag = {
  canDrag: boolean;
  start: (stop: Stop, picture: ReactNode, y: number) => void;
  move: (y: number) => void;
  end: (isDropped: boolean) => void;
};

const DragContext = createContext<Drag | null>(null);

/** The copy of a row that follows the finger. Heights are measured from the top of the list. */
type Held = { stop: Stop; picture: ReactNode; height: number; top: number };
/** The space the other places leave for it. */
type Room = Landing & { stopId: string; height: number; glides: boolean };
/** The finger, how far down the row it took hold, and everything as it is right now. */
type Finger = {
  y: number;
  grip: number;
  held: Held;
  home: Room;
  room: Room;
  spots: Landing[];
};

const RoomContext = createContext<Room | null>(null);

/**
 * Days whose places can be dragged by their handles, to another spot or another day.
 * The other places move apart to make room, as in Apple's own lists.
 */
export function DragList({
  onMove,
  onDragging,
  canDrag = true,
  covered = 0,
  onLayout,
  style,
  children,
}: DragListProps) {
  const colors = useColors();
  const reduceMotion = useReduceMotion();
  const list = useRef<ComponentRef<typeof View>>(null);
  // Letting go can come before the last move is drawn, so the latest is kept here too.
  const finger = useRef<Finger | null>(null);
  const frame = useRef(0);
  const [held, setHeld] = useState<Held | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [isSettling, setIsSettling] = useState(false);

  // On the website a View is an ordinary element.
  const element = () => list.current as unknown as HTMLElement;

  function follow() {
    const now = finger.current;
    if (!now) return;
    const { height } = now.held;
    const box = element().getBoundingClientRect();
    const top = Math.max(0, Math.min(box.height - height, now.y - now.grip - box.top));
    now.held = { ...now.held, top };
    setHeld(now.held);

    const spot = closest(now.spots, top);
    // Everything in the list depends on this one, so it only changes when it has to.
    if (!spot || (spot.day === now.room.day && spot.top === now.room.top)) return;
    now.room = { ...now.room, ...spot, glides: !reduceMotion };
    setRoom(now.room);
  }

  /** Scrolls while a place is held near the edge, and keeps going until it's let go. */
  function scrollAtEdges() {
    const scroller = scrollerOf(element());
    let last = performance.now();
    const step = (time: number) => {
      if (!finger.current || !scroller) return;
      const { y } = finger.current;
      const { top, bottom } = scroller.getBoundingClientRect();
      const over = Math.max(0, y - (bottom - EDGE)) - Math.max(0, top + covered + EDGE - y);
      const before = scroller.scrollTop;
      const speed = FASTEST * Math.max(-1, Math.min(1, over / EDGE));
      scroller.scrollTop += (speed * Math.min(50, time - last)) / 1000;
      last = time;
      if (scroller.scrollTop !== before) follow();
      frame.current = requestAnimationFrame(step);
    };
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(step);
  }

  function start(stop: Stop, picture: ReactNode, y: number) {
    // One at a time: the last one may still be settling.
    if (held) return;
    const row = element()
      .querySelector(`[data-stop="${CSS.escape(stop.id)}"]`)
      ?.getBoundingClientRect();
    if (!row) return;
    const { height } = row;
    const top = row.top - element().getBoundingClientRect().top;
    const copy = { stop, picture, height, top };
    const { id: stopId, day, position: index } = stop;
    const home = { stopId, day, index, top, height, glides: false };
    // Measured once, before anything makes room.
    const spots = landings(readDays(element()), copy);
    finger.current = { y, grip: y - row.top, held: copy, home, room: home, spots };
    setHeld(copy);
    setRoom(home);
    onDragging?.(true);
    scrollAtEdges();
  }

  function move(y: number) {
    if (!finger.current) return;
    finger.current.y = y;
    follow();
  }

  function end(isDropped: boolean) {
    const now = finger.current;
    finger.current = null;
    cancelAnimationFrame(frame.current);
    if (!now) return;
    const { stop } = now.held;
    const last = isDropped ? now.room : now.home;
    const to = moveTo(stop, last);

    const finish = () => {
      setHeld(null);
      setRoom(null);
      setIsSettling(false);
      onDragging?.(false);
      if (to) onMove(stop, to.day, to.position);
    };
    if (reduceMotion) return finish();
    // Settles into the space made for it, and only then does the list change.
    setIsSettling(true);
    setHeld({ ...now.held, top: last.top });
    setRoom(last);
    setTimeout(finish, SETTLE);
  }

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return (
    <RoomContext value={room}>
      <DragContext value={{ canDrag, start, move, end }}>
        <View ref={list} onLayout={onLayout} style={[styles.list, style]}>
          {children}
          {room && (
            <View
              style={[
                styles.spot,
                { top: room.top + 4, height: room.height - 8, borderColor: colors.accent },
                room.glides && styles.glides,
              ]}
            />
          )}
          {held && (
            <View
              aria-hidden
              style={[
                styles.held,
                { top: held.top, minHeight: held.height },
                { backgroundColor: colors.card, borderColor: colors.line },
                isSettling && styles.glides,
              ]}
            >
              {held.picture}
              <View style={styles.handle}>
                <HandleIcon color={colors.text} />
              </View>
            </View>
          )}
        </View>
      </DragContext>
    </RoomContext>
  );
}

/** How the rows of one day make room for a place that's being dragged. */
export function useRoom(day: Day) {
  const room = useContext(RoomContext);

  return {
    /** For the row at `index`, or the space after the last one. */
    before: (index: number): StyleProp<ViewStyle> =>
      room && [
        { marginTop: room.day === day && room.index === index ? room.height : 0 },
        room.glides && styles.glides,
      ],
    /** The row being dragged takes no space, but stays, because the finger is still on it. */
    lifted: (stop: Stop): StyleProp<ViewStyle> => room?.stopId === stop.id && styles.lifted,
  };
}

/**
 * Three lines that pick a place up. A swipe left often starts here too, so it waits to
 * see which way the finger goes: up or down drags, sideways is left to the row.
 */
export function DragHandle({ stop, isOff, children }: DragHandleProps) {
  const colors = useColors();
  const drag = useContext(DragContext);
  /** Where a finger came down, until it's clear which way it's going. */
  const waiting = useRef<{ x: number; y: number } | null>(null);
  // Keeps its space, so the names don't jump when dragging becomes possible.
  if (!drag?.canDrag) return <View style={styles.handle} />;
  if (isOff) {
    return (
      <View aria-hidden style={styles.handle}>
        <HandleIcon color={colors.secondaryText} />
      </View>
    );
  }

  // Fingers are measured from the top of the page, rows from the top of the screen.
  const yOf = ({ nativeEvent }: GestureResponderEvent) => nativeEvent.pageY - window.scrollY;

  function move(event: GestureResponderEvent) {
    const y = yOf(event);
    if (waiting.current) {
      const down = Math.abs(y - waiting.current.y);
      const across = Math.abs(event.nativeEvent.pageX - waiting.current.x);
      if (down < LIFT || down < across) return;
      drag?.start(stop, children, waiting.current.y);
      waiting.current = null;
    }
    drag?.move(y);
  }

  function end(isDropped: boolean) {
    if (!waiting.current) drag?.end(isDropped);
    waiting.current = null;
  }

  return (
    <View
      // VoiceOver uses the menu instead, which says where a place goes.
      aria-hidden
      onStartShouldSetResponder={() => true}
      onResponderGrant={(event) => {
        waiting.current = { x: event.nativeEvent.pageX, y: yOf(event) };
      }}
      onResponderMove={move}
      onResponderRelease={() => end(true)}
      onResponderTerminate={() => end(false)}
      // The row can take over to swipe, but not once a place is picked up.
      onResponderTerminationRequest={() => waiting.current !== null}
      // The row around it opens a menu when clicked, and this isn't that.
      {...({ onClick: (event: Event) => event.stopPropagation() } as object)}
      style={[styles.handle, styles.grab]}
    >
      <HandleIcon color={colors.secondaryText} />
    </View>
  );
}

/** Reads where every place is right now, measured from the top of the list. */
function readDays(list: HTMLElement): DayRows[] {
  const { top: listTop } = list.getBoundingClientRect();
  return [...list.querySelectorAll<HTMLElement>('[data-day]')].map((card) => ({
    day: dayFromAddress(card.dataset.day),
    // An empty day's first place goes right under its title.
    top: (card.firstElementChild?.getBoundingClientRect().bottom ?? 0) - listTop,
    rows: [...card.querySelectorAll('[data-stop]')].map((row) => {
      const { top, bottom } = row.getBoundingClientRect();
      return { top: top - listTop, bottom: bottom - listTop };
    }),
  }));
}

/** The part of the page that scrolls, with the list inside it. */
function scrollerOf(element: HTMLElement): HTMLElement | null {
  let parent = element.parentElement;
  while (parent && getComputedStyle(parent).overflowY !== 'auto') parent = parent.parentElement;
  return parent;
}

/** Styles only the website has. */
const web = (style: object) => style as ViewStyle;

/** How much of the handle's touch area reaches past its lines, on each side. */
const REACH = 13;

const styles = StyleSheet.create({
  handle: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    // Easy to hit, while its lines still end where the day's title line ends.
    width: MIN_TOUCH,
    minHeight: MIN_TOUCH,
    marginVertical: -spacing.s,
    marginHorizontal: -REACH,
  },
  // A finger here never scrolls the page.
  grab: web({ touchAction: 'none', cursor: 'grab' }),
  // Places moving apart above the screen shouldn't make the browser scroll to compensate.
  list: web({ overflowAnchor: 'none' }),
  lifted: { height: 0, opacity: 0 },
  spot: {
    position: 'absolute',
    left: spacing.s,
    right: spacing.s,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 10,
    zIndex: 4,
    pointerEvents: 'none',
  },
  held: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderWidth: 1,
    borderRadius: 14,
    boxShadow: '0 4px 18px rgba(0, 0, 0, 0.3)',
    ...web({ cursor: 'grabbing' }),
  },
  glides: web({
    transitionProperty: 'top, margin-top',
    transitionDuration: `${SETTLE}ms`,
    transitionTimingFunction: 'ease-out',
  }),
});
