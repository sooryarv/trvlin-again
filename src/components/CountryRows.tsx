import type { ReactNode } from 'react';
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
      style={({ pressed }) => [styles.row, { borderColor: colors.line }, pressed && styles.pressed]}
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
  /** Something short to know about it, like when you were there. */
  note?: string;
  /** The note is something you could add, so it's coloured like a button. */
  isAsking?: boolean;
  /** Puts it on the list, or takes it off. */
  onPress: () => void;
  /** Shows or hides what else there is to say about it. Then only the circle takes it off. */
  onOpen?: () => void;
  isOpen?: boolean;
  /** What it opens into. */
  children?: ReactNode;
};

/** A country with a circle to tick. */
export function CountryRow({
  name,
  isOn,
  note,
  isAsking = false,
  onPress,
  onOpen,
  isOpen = false,
  children,
}: CountryProps) {
  const colors = useColors();
  const label = note ? `${name}, ${note}` : name;
  const words = (
    <View style={styles.title}>
      <Text style={[text.body, { color: colors.text }]}>{name}</Text>
      {note && (
        <Text style={[text.footnote, { color: isAsking ? colors.accent : colors.secondaryText }]}>
          {note}
        </Text>
      )}
    </View>
  );

  return (
    <View style={[styles.line, { borderColor: colors.line }]}>
      <View style={styles.country}>
        {onOpen ? (
          <Pressable
            role="button"
            aria-expanded={isOpen}
            aria-label={label}
            onPress={onOpen}
            style={({ pressed }) => [styles.words, styles.name, pressed && styles.pressed]}
          >
            {words}
          </Pressable>
        ) : (
          <View aria-hidden style={[styles.words, styles.name]}>
            {words}
          </View>
        )}
        {!onOpen && <View style={styles.room} />}
        {/* It covers the whole row until there's something to open. It's the same button either
            way, so VoiceOver and keyboards stay on it when you tick it. */}
        <Pressable
          role="button"
          aria-label={onOpen ? name : label}
          {...isPressed(isOn)}
          onPress={onPress}
          style={({ pressed }) => [
            styles.ticker,
            !onOpen && StyleSheet.absoluteFill,
            pressed && styles.pressed,
          ]}
        >
          <Tick isOn={isOn} />
        </Pressable>
      </View>
      {isOpen && <View style={styles.more}>{children}</View>}
    </View>
  );
}

/** One more thing about a country that's either so or not, with a circle of its own. */
export function TickLine({
  label,
  isOn,
  onPress,
}: Pick<CountryProps, 'isOn' | 'onPress'> & { label: string }) {
  const colors = useColors();

  return (
    <Pressable
      role="button"
      {...isPressed(isOn)}
      onPress={onPress}
      style={({ pressed }) => [styles.tickLine, pressed && styles.pressed]}
    >
      <Text style={[text.body, styles.words, { color: colors.text }]}>{label}</Text>
      <Tick isOn={isOn} />
    </Pressable>
  );
}

function Tick({ isOn }: { isOn: boolean }) {
  const colors = useColors();

  return (
    <View
      style={[
        styles.tick,
        { borderColor: isOn ? colors.text : colors.secondaryText },
        isOn && { backgroundColor: colors.text },
      ]}
    >
      {isOn && <View style={[styles.check, { borderColor: colors.card }]} />}
    </View>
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
  line: { borderTopWidth: 1 },
  country: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: MIN_TOUCH + spacing.xs,
    paddingLeft: spacing.m,
  },
  name: { justifyContent: 'center', paddingVertical: spacing.s },
  /** Keeps words out from under the circle, while its button covers the row. */
  room: { width: iconSize(24), marginHorizontal: spacing.m },
  ticker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    minWidth: MIN_TOUCH + spacing.m,
    paddingRight: spacing.m,
  },
  more: { paddingHorizontal: spacing.m, paddingBottom: spacing.xs },
  tickLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    minHeight: MIN_TOUCH + spacing.xs,
  },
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
