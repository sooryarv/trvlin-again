import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COUNTRIES } from '@/countries';
import type { GlobePick } from '@/globe';
import { iconSize, MIN_TOUCH, spacing, text, useColors } from '@/theme';
import { groupOf } from '@/trips';
import type { CountryList, TripData } from '@/trips';

import { Button } from './Button';
import { Swatch } from './CountryKey';
import { countCountries, countryWords, nations } from './countryWords';
import { dateRange, monthYear } from './dateRange';
import { focusHere } from './focusHere';
import { HOME_PIN } from './globePins';
import { GROUP_NAMES, GroupMark } from './GroupMark';
import { Sheet } from './Sheet';
import type { SheetSize } from './sheetHeights';

type Props = {
  data: TripData;
  today: string;
  picked: GlobePick | null;
  onPick: (pick: GlobePick) => void;
  /** Without this, like in the example, there's nothing to change. */
  canEdit: boolean;
  onSettle: (height: number, smallest: number) => void;
  isLeaving: boolean;
};

const LABELS: Record<SheetSize, string> = {
  small: 'Show your countries',
  half: 'Make the list taller',
  tall: 'Hide your countries',
};
/** How much of the screen the words on the card may cover. */
const LONG = 0.2;
const LISTS: { list: CountryList; title: string }[] = [
  { list: 'visited', title: 'Been there' },
  { list: 'wishlist', title: 'Wishlist' },
];

/**
 * Says what you picked on the globe. Pull it up for every country on your lists, so nothing
 * depends on finding one on the globe.
 */
export function GlobeSheet({ data, today, picked, onPick, canEdit, onSettle, isLeaving }: Props) {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [size, setSize] = useState<SheetSize>('small');
  const said = useRef<ComponentRef<typeof View>>(null);
  const { countries } = data;
  const small = [text.footnote, { color: colors.secondaryText }];
  const hasCountries = countries.length > 0;

  // With very large text these words would cover the globe. Then they go above the list, so
  // only their beginning shows until you pull the card up.
  const { height } = useWindowDimensions();
  const [wordsHeight, setWordsHeight] = useState(0);
  const isLong = wordsHeight > height * LONG;
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (isLong && size === 'small') list.current?.scrollTo({ y: 0, animated: false });
  }, [isLong, size]);
  const about = (
    <View onLayout={({ nativeEvent }) => setWordsHeight(nativeEvent.layout.height)}>
      <About data={data} today={today} picked={picked} canEdit={canEdit} />
    </View>
  );

  return (
    <Sheet
      size={size}
      onResize={setSize}
      onSettle={onSettle}
      isLeaving={isLeaving}
      peek={isLong ? height * LONG : 0}
      labels={LABELS}
      header={
        <View ref={said} tabIndex={-1} aria-live="polite" style={styles.header}>
          <Text role="heading" aria-level={2} style={[text.title, { color: colors.text }]}>
            {nameOf(data, picked)}
          </Text>
          {!isLong && about}
        </View>
      }
    >
      <ScrollView
        ref={list}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + spacing.l }]}
      >
        {isLong && about}
        {LISTS.map(({ list, title }) => {
          const mine = COUNTRIES.flatMap(({ code, name }) => {
            const country = countries.find((other) => other.code === code && other.list === list);
            return country ? [{ code, name, lastVisit: country.lastVisit }] : [];
          }).sort((a, b) => a.name.localeCompare(b.name));
          if (mine.length === 0) return null;
          return (
            <View key={list} style={styles.part}>
              <View style={styles.line}>
                <Swatch list={list} />
                <Text role="heading" aria-level={3} style={[text.headline, { color: colors.text }]}>
                  {title}
                </Text>
              </View>
              <View
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
              >
                {mine.map(({ code, name, lastVisit }, index) => (
                  <Pressable
                    key={code}
                    role="button"
                    onPress={() => {
                      onPick({ country: code });
                      // Makes room to see it, and VoiceOver goes along.
                      setSize('small');
                      focusHere(said);
                    }}
                    style={({ pressed }) => [
                      styles.row,
                      { borderColor: colors.line },
                      index === 0 && styles.first,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={[text.body, styles.words, { color: colors.text }]}>{name}</Text>
                    {lastVisit && <Text style={small}>{monthYear(lastVisit)}</Text>}
                  </Pressable>
                ))}
              </View>
            </View>
          );
        })}
        {!hasCountries && (
          <Text style={[text.body, { color: colors.secondaryText }]}>
            The countries you’ve been to are coloured in, once you’ve said which.
          </Text>
        )}
        {canEdit && (
          <View style={styles.start}>
            <Button
              label={hasCountries ? 'Edit your countries' : 'Add your countries'}
              onPress={() => router.push('/settings/countries?from=globe')}
            />
          </View>
        )}
      </ScrollView>
    </Sheet>
  );
}

/** The country, trip or home you tapped, or how many countries you've been to. */
function nameOf({ countries, profile, trips }: TripData, picked: GlobePick | null): string {
  if (picked && 'country' in picked) {
    return COUNTRIES.find(({ code }) => code === picked.country)?.name ?? picked.country;
  }
  const pin = picked?.pin;
  const place = pin === HOME_PIN ? profile.home : trips.find(({ id }) => id === pin);
  const { visited } = countCountries(countries);
  return place?.name ?? (visited > 0 ? nations(visited) : 'Your globe');
}

/** What there is to say about it, and what you can do with it. */
function About({
  data,
  today,
  picked,
  canEdit,
}: Pick<Props, 'data' | 'today' | 'picked' | 'canEdit'>) {
  const router = useRouter();
  const colors = useColors();
  const { countries } = data;
  const words = [text.body, styles.words, { color: colors.secondaryText }];

  if (picked && 'country' in picked) {
    const { country: code } = picked;
    const lists = countries.filter((country) => country.code === code).map(({ list }) => list);
    return (
      <View style={styles.line}>
        {lists.length > 0 && <Swatch list={lists.includes('visited') ? 'visited' : 'wishlist'} />}
        <Text style={words}>{countryWords(countries, code)}</Text>
      </View>
    );
  }

  if (picked?.pin === HOME_PIN) {
    return (
      <View style={[styles.line, styles.wraps]}>
        <Text style={[words, styles.wide]}>Home</Text>
        {canEdit && (
          <Button label="Change" onPress={() => router.push('/settings/home?from=globe')} />
        )}
      </View>
    );
  }

  const trip = data.trips.find(({ id }) => id === picked?.pin);
  if (trip) {
    const group = groupOf(trip, today);
    const { startDate, endDate } = trip;
    const when = startDate ? dateRange(startDate, endDate ?? startDate) : 'no dates yet';
    return (
      <View style={[styles.line, styles.wraps]}>
        <View style={[styles.line, styles.wide]}>
          <GroupMark group={group} />
          <Text style={words}>{`${GROUP_NAMES[group]}, ${when}`}</Text>
        </View>
        <Button
          label="Open"
          accessibilityLabel={`Open your trip: ${trip.name}`}
          onPress={() => router.push(`/trip/${trip.id}?from=globe`)}
        />
      </View>
    );
  }

  return (
    <Text style={words}>
      {countries.length > 0
        ? 'Tap a country to get closer, or pull this up for your list.'
        : 'Tap a country to get closer.'}
    </Text>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs, paddingHorizontal: spacing.m, paddingBottom: spacing.m },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  words: { flex: 1, minWidth: 0 },
  // A button goes below the words once there isn't this much room for them.
  wraps: { flexWrap: 'wrap' },
  wide: { flexGrow: 1, flexShrink: 1, flexBasis: iconSize(200), minWidth: 0 },
  list: { gap: spacing.l, paddingHorizontal: spacing.m, paddingTop: spacing.s },
  part: { gap: spacing.s },
  card: { borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    alignContent: 'center',
    columnGap: spacing.m,
    minHeight: MIN_TOUCH + spacing.xs,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderTopWidth: 1,
  },
  first: { borderTopWidth: 0 },
  start: { alignItems: 'flex-start' },
  pressed: { opacity: 0.6 },
});
