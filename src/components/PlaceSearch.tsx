import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import type { ComponentRef, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { usePlaceSearch } from '@/search';
import type { PlaceSearch as Search } from '@/search';
import { MIN_TOUCH, spacing, text, useColors } from '@/theme';
import type { Stop, Trip } from '@/trips';

import { ActionSheet } from './ActionSheet';
import { Button } from './Button';
import { count } from './dateRange';
import { dayLabel, daysOf } from './dayNames';
import type { Day } from './dayNames';
import { SearchIcon } from './icons';
import { ListCard } from './ListCard';

/** A place to add. It has no pin if it was only a name. */
export type NewPlace = Pick<Stop, 'name' | 'latitude' | 'longitude'>;

type Props = {
  trip: Trip;
  /** Where a place already is in the trip, in words, if it's there. */
  whereIs: (place: NewPlace & { latitude: number; longitude: number }) => string | null;
  onAdd: (place: NewPlace, day: Day) => void;
  /** The results appear at the top of the page, so go there. */
  onStart: () => void;
  /** What's on the page when nobody is searching. */
  children: ReactNode;
};

/** A search field that stays in view. Its results take the place of the page below it. */
export function PlaceSearch({ trip, whereIs, onAdd, onStart, children }: Props) {
  const colors = useColors();
  const { search, start, stop } = usePlaceSearch();
  const [words, setWords] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [adding, setAdding] = useState<NewPlace | null>(null);
  const field = useRef<ComponentRef<typeof TextInput>>(null);

  function submit(wanted: string) {
    if (!wanted.trim()) return;
    void start(wanted.trim());
    onStart();
  }

  function close() {
    field.current?.blur();
    setWords('');
    stop();
  }

  return (
    <>
      <View style={[styles.bar, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.field,
            { backgroundColor: colors.card, borderColor: isFocused ? colors.accent : colors.line },
          ]}
        >
          <SearchIcon color={colors.secondaryText} />
          <TextInput
            ref={field}
            aria-label="Search places"
            placeholder="Search places"
            placeholderTextColor={colors.secondaryText}
            value={words}
            onChangeText={setWords}
            onSubmitEditing={() => submit(words)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect={false}
            maxLength={120}
            style={[text.body, styles.words, { color: colors.text }]}
          />
        </View>
        {(isFocused || words !== '' || search.status !== 'off') && (
          <Button label={search.status === 'off' ? 'Cancel' : 'Done'} onPress={close} />
        )}
      </View>

      {search.status === 'off' ? (
        children
      ) : (
        <Results
          search={search}
          whereIs={whereIs}
          onChoose={setAdding}
          onRetry={() => submit(search.words)}
        />
      )}

      {adding && (
        <ActionSheet
          title={`Add ${adding.name} to`}
          actions={daysOf(trip).map((day) => ({
            label: dayLabel(trip, day),
            onPress: () => onAdd(adding, day),
          }))}
          onClose={() => setAdding(null)}
        />
      )}
    </>
  );
}

type ResultsProps = Pick<Props, 'whereIs'> & {
  search: Exclude<Search, { status: 'off' }>;
  onChoose: (place: NewPlace) => void;
  onRetry: () => void;
};

function Results({ search, whereIs, onChoose, onRetry }: ResultsProps) {
  const colors = useColors();
  const { status, words } = search;
  const places = status === 'done' ? search.places : [];

  return (
    <View style={styles.results}>
      <ListCard title="Results">
        <Text role="status" style={[text.footnote, styles.status, { color: colors.secondaryText }]}>
          {messageFor(search)}
        </Text>
        {status === 'failed' && (
          <View style={styles.retry}>
            <Button label="Try again" onPress={onRetry} />
          </View>
        )}
        {places.map((place) => {
          const { id, name, detail, latitude, longitude } = place;
          return (
            <ResultRow
              key={id}
              name={name}
              detail={detail}
              already={whereIs(place)}
              onPress={() => onChoose({ name, latitude, longitude })}
            />
          );
        })}
        {status !== 'searching' && (
          <ResultRow
            name={`“${words}” by name`}
            detail="No pin on the map"
            isLast
            onPress={() => onChoose({ name: words, latitude: null, longitude: null })}
          />
        )}
      </ListCard>
      {places.length > 0 && (
        // The licence of the data asks for this, wherever its results are shown.
        <Link
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          style={[text.footnote, styles.credit, { color: colors.secondaryText }]}
        >
          Results from OpenStreetMap
        </Link>
      )}
    </View>
  );
}

function messageFor(search: ResultsProps['search']): string {
  if (search.status === 'searching') return 'Searching…';
  if (search.status === 'failed') return `${whyItFailed(search)} You can try again in a minute.`;
  return search.places.length > 0
    ? count(search.places.length, 'place')
    : `Nothing found for “${search.words}”. Check the spelling, or add the city.`;
}

function whyItFailed({ problem, code }: Extract<Search, { status: 'failed' }>): string {
  switch (problem) {
    case 'unreachable':
      return 'Couldn’t reach the search service. Check your connection.';
    case 'slow':
      return 'The search service took too long to answer.';
    case 'refused':
      return `The search service turned this search away (error ${code}).`;
    case 'unreadable':
      return 'The search service sent an answer that doesn’t make sense.';
  }
}

type RowProps = {
  name: string;
  detail: string;
  already?: string | null;
  isLast?: boolean;
  onPress: () => void;
};

function ResultRow({ name, detail, already, isLast = false, onPress }: RowProps) {
  const colors = useColors();
  const small = [text.footnote, { color: colors.secondaryText }];

  return (
    <Pressable
      role="button"
      aria-label={['Add ' + name, detail, already].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderColor: colors.line },
        // The edge of the card already ends the list.
        isLast && styles.last,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.about}>
        <Text style={[text.body, { color: colors.text }]}>{name}</Text>
        {detail !== '' && <Text style={small}>{detail}</Text>}
        {already && <Text style={small}>{already}</Text>}
      </View>
      <Text style={[text.headline, { color: colors.accent }]}>Add</Text>
    </Pressable>
  );
}

/** Styles only the website has. The phone app will use Apple's own search bar instead. */
const web = <T extends TextStyle | ViewStyle>(style: object) => style as T;

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    marginTop: spacing.s,
    paddingVertical: spacing.s,
    ...web<ViewStyle>({ position: 'sticky', top: 0, zIndex: 2 }),
  },
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    paddingLeft: spacing.m,
    borderWidth: 1.5,
    borderRadius: 14,
  },
  words: {
    flex: 1,
    // Lets it get narrower than the browser would like, to make room for Cancel.
    minWidth: 0,
    minHeight: MIN_TOUCH,
    paddingRight: spacing.m,
    // The whole field shows that it's chosen, so the browser doesn't have to.
    ...web<TextStyle>({ outlineStyle: 'none' }),
  },
  results: { marginTop: spacing.s },
  status: { marginHorizontal: spacing.m, paddingTop: spacing.s },
  retry: { alignItems: 'flex-start', marginHorizontal: spacing.m },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    minHeight: 60,
    marginHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderBottomWidth: 1,
  },
  last: { borderBottomWidth: 0 },
  pressed: { opacity: 0.6 },
  about: { flex: 1 },
  credit: {
    alignSelf: 'flex-start',
    paddingVertical: 14,
    paddingHorizontal: spacing.m,
    textDecorationLine: 'underline',
  },
});
