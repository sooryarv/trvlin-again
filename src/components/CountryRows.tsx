import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Continent, Nation } from '@/countries';
import { iconSize, MIN_TOUCH, spacing, text, useColors } from '@/theme';

import { Chevron } from './CardRow';

type ContinentProps = {
  name: Continent;
  /** The countries on it that are on the list. */
  chosen: Nation[];
  /** "6 of 46", or only "2". */
  amount: string;
  isOpen: boolean;
  onPress: () => void;
};

/** A continent that opens into its countries. Closed, it still names yours. */
export function ContinentRow({ name, chosen, amount, isOpen, onPress }: ContinentProps) {
  const colors = useColors();
  const small = [text.footnote, { color: colors.secondaryText }];

  return (
    <Pressable
      role="button"
      aria-expanded={isOpen}
      aria-label={`${name}, ${amount}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderColor: colors.line },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.words}>
        <View style={styles.title}>
          <Text role="heading" aria-level={2} style={[text.headline, { color: colors.text }]}>
            {name}
          </Text>
          <Text style={small}>{amount}</Text>
        </View>
        {/* Always one line, so the countries below it stay where they are as you choose. */}
        <Text numberOfLines={1} style={small}>
          {chosen.map((nation) => nation.name).join(', ') || 'None yet'}
        </Text>
      </View>
      <Chevron turn={isOpen ? -45 : 135} />
    </Pressable>
  );
}

type CountryProps = {
  name: string;
  isOn: boolean;
  /** Says it's on your other list. */
  note?: string;
  /** Leave this out for a country that can't be on this list. */
  onPress?: () => void;
};

/** A country with a circle to tick. */
export function CountryRow({ name, isOn, note, onPress }: CountryProps) {
  const colors = useColors();
  const line = [styles.row, styles.country, { borderColor: colors.line }];
  const words = (
    <View style={[styles.words, styles.title]}>
      <Text style={[text.body, { color: onPress ? colors.text : colors.secondaryText }]}>
        {name}
      </Text>
      {note && <Text style={[text.footnote, { color: colors.secondaryText }]}>{note}</Text>}
    </View>
  );
  if (!onPress) return <View style={line}>{words}</View>;

  return (
    <Pressable
      role="button"
      {...isPressed(isOn)}
      onPress={onPress}
      style={({ pressed }) => [line, pressed && styles.pressed]}
    >
      {words}
      <View
        style={[
          styles.tick,
          { borderColor: isOn ? colors.text : colors.secondaryText },
          isOn && { backgroundColor: colors.text },
        ]}
      >
        {isOn && <View style={[styles.check, { borderColor: colors.card }]} />}
      </View>
    </Pressable>
  );
}

/** Each platform has its own way to say that a button is on. */
const isPressed = (isOn: boolean): object =>
  Platform.OS === 'web' ? { 'aria-pressed': isOn } : { 'aria-selected': isOn };

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    minHeight: 60,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderTopWidth: 1,
  },
  country: { minHeight: MIN_TOUCH + spacing.xs },
  words: { flex: 1, minWidth: 0 },
  title: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: spacing.m,
  },
  pressed: { opacity: 0.6 },
  tick: {
    flexShrink: 0,
    alignItems: 'center',
    width: iconSize(24),
    height: iconSize(24),
    borderWidth: iconSize(2),
    borderRadius: 999,
  },
  // Two sides of a box, turned.
  check: {
    width: iconSize(6),
    height: iconSize(11),
    marginTop: iconSize(2.5),
    borderRightWidth: iconSize(2.5),
    borderBottomWidth: iconSize(2.5),
    transform: [{ rotate: '45deg' }],
  },
});
