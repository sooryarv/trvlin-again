import { Link } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SMALL_MAP, SmallMap } from '@/map';
import { paperMarks } from '@/paper';
import { spacing, text, textSize, useColors } from '@/theme';
import { hasLocation } from '@/trips';
import type { Stop } from '@/trips';

import { dayName } from './dayNames';
import type { Day } from './dayNames';
import { OpenIcon } from './icons';
import { BOTTOM_SPACE, PAGE_WIDTH } from './Screen';
import { useReduceMotion } from './useReduceMotion';
import { useToastHeight } from './toastHeight';

type Props = {
  day: Day;
  stops: Stop[];
  /** Places that were just added, so you can see where they went. */
  newIds: string[];
  onOpen: () => void;
  /** Out of the way for now, while something else needs the space. */
  isHidden: boolean;
};

const EDGE = 4;
const WIDTH = SMALL_MAP.width + EDGE * 2;

/**
 * One day on a small map that stays in the lower right corner of a page. Put it last:
 * its own place is after the list, so everything above can be scrolled clear of it.
 */
export function CornerMap({ day, stops, newIds, onOpen, isHidden }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const toastHeight = useToastHeight();
  const credit = [text.footnote, styles.link, { color: colors.secondaryText }];

  // On a wide screen there's room beside the list, so it moves out as far as it can.
  const beside = Math.max(0, (window.width - PAGE_WIDTH) / 2);
  const bottom = insets.bottom + spacing.m + (toastHeight && toastHeight + spacing.s);

  return (
    <View
      {...paperMarks.words}
      style={[
        styles.corner,
        isHidden && styles.hidden,
        { marginRight: -Math.min(beside, WIDTH + spacing.m) },
        web({
          position: 'sticky',
          bottom,
          transition: reduceMotion ? undefined : 'bottom 200ms ease-out, opacity 200ms ease-out',
        }),
      ]}
    >
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Pressable
          role="button"
          aria-label={`Open the map of ${dayName(day)}`}
          onPress={onOpen}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <SmallMap stops={stops.filter(hasLocation)} isTrail={day !== null} newIds={newIds} />
          <View style={[styles.tag, styles.day, { backgroundColor: colors.card }]}>
            <Text style={[text.footnote, styles.dayName, { color: colors.text }]}>
              {dayName(day)}
            </Text>
          </View>
          <View style={[styles.tag, styles.open, { backgroundColor: colors.card }]}>
            <OpenIcon color={colors.text} />
          </View>
        </Pressable>
        <View style={styles.credit}>
          <Link href="https://openmaptiles.org" target="_blank" style={credit}>
            © OpenMapTiles
          </Link>
          <Link href="https://www.openstreetmap.org/copyright" target="_blank" style={credit}>
            © OpenStreetMap
          </Link>
        </View>
      </View>
    </View>
  );
}

/** Styles only the website has. The phone app ignores them. */
const web = (style: object) => (Platform.OS === 'web' ? (style as ViewStyle) : null);

const styles = StyleSheet.create({
  corner: {
    alignSelf: 'flex-end',
    marginTop: 'auto',
    // Rests where it sticks, instead of above the space that every page keeps free.
    marginBottom: spacing.m - BOTTOM_SPACE,
    paddingTop: spacing.m,
    // In front of the search field too, which it can touch when a phone is on its side.
    zIndex: 3,
    // The clear edge above the map lets touches through, to the place behind it.
    pointerEvents: 'box-none',
  },
  hidden: { opacity: 0, pointerEvents: 'none' },
  card: {
    width: WIDTH,
    padding: EDGE,
    borderRadius: 6,
    boxShadow: '0 2px 12px rgba(0, 0, 0, 0.3)',
  },
  pressed: { opacity: 0.8 },
  tag: {
    position: 'absolute',
    bottom: 6,
    justifyContent: 'center',
    height: 26,
    borderRadius: 7,
  },
  day: { left: 6, paddingHorizontal: spacing.s },
  // Stays inside the small map, however large the reader's text is.
  dayName: { fontWeight: '600', ...web({ fontSize: `min(${textSize(13)}, 18px)` }) },
  open: { right: 6, alignItems: 'center', width: 26 },
  // Apple's least for something small to tap is 28 points, so the last link reaches past the card.
  credit: { marginBottom: -6 },
  link: { paddingVertical: 5, ...web({ fontSize: 11, lineHeight: 18 }) },
});
