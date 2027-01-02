import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { paperMarks } from '@/paper';
import { iconSize, MIN_TOUCH, spacing, text, useColors } from '@/theme';
import type { Country, CountryList } from '@/trips';

import { countCountries, nations } from './countryWords';

/** Says what the colours on the globe mean, and leads to your countries. */
export function CountryKey({ countries }: { countries: Country[] }) {
  const router = useRouter();
  const colors = useColors();
  const { visited, wishlist } = countCountries(countries);
  const ink = { color: colors.text };
  if (visited + wishlist === 0) return null;

  return (
    <Pressable
      role="button"
      aria-label={[
        visited > 0 && `${nations(visited)} you’ve been to`,
        wishlist > 0 && `${wishlist} on your wishlist`,
      ]
        .filter(Boolean)
        .join(', ')}
      onPress={() => router.push('/settings/countries?from=trips')}
      style={({ pressed }) => [styles.key, pressed && styles.pressed]}
    >
      <View {...paperMarks.words} style={styles.lists}>
        {visited > 0 && (
          <View style={styles.list}>
            <Swatch list="visited" />
            <Text style={[text.headline, styles.words, ink]}>{nations(visited)}</Text>
          </View>
        )}
        {wishlist > 0 && (
          <View style={styles.list}>
            <Swatch list="wishlist" />
            <Text style={[text.body, styles.words, ink]}>{wishlist} on your wishlist</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

/** A bit of land from the globe: green with a line around it, or dotted with a dashed one. */
export function Swatch({ list }: { list: CountryList }) {
  const { globe } = useColors();

  if (list === 'visited') {
    const color = { backgroundColor: globe.visited[1], borderColor: globe.visitedEdge };
    return <View style={[styles.swatch, color]} />;
  }
  const dot = [styles.dot, { backgroundColor: globe.wishlist }];
  return (
    <View
      style={[
        styles.swatch,
        styles.dashed,
        { backgroundColor: globe.land[1], borderColor: globe.wishlist },
      ]}
    >
      <View style={dot} />
      <View style={dot} />
    </View>
  );
}

const styles = StyleSheet.create({
  // Tall enough to tap, without pushing the first trip further down.
  key: {
    justifyContent: 'center',
    minHeight: MIN_TOUCH,
    maxWidth: '100%',
    marginVertical: -spacing.s,
  },
  // Each list stays in one piece. With large text, they go below each other.
  lists: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: spacing.l,
    rowGap: spacing.xs,
  },
  list: { flexDirection: 'row', alignItems: 'center', gap: spacing.s, maxWidth: '100%' },
  words: { flexShrink: 1 },
  swatch: {
    flexDirection: 'row',
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    width: iconSize(16),
    height: iconSize(16),
    borderWidth: iconSize(2),
  },
  dashed: { borderStyle: 'dashed' },
  dot: { width: iconSize(2.5), height: iconSize(2.5) },
  pressed: { opacity: 0.6 },
});
