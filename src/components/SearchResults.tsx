import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { FoundPlace, PlaceSearch } from '@/search';
import { spacing, text, useColors } from '@/theme';

import { Button } from './Button';
import { count } from './dateRange';
import { ListCard } from './ListCard';

type Props = {
  title: string;
  /** What the button beside each result does. */
  verb: 'Add' | 'Choose';
  /** What to do, while nobody has searched yet. */
  hint?: string;
  /** What else to try when nothing is found, like "add the city". */
  tip: string;
  search: PlaceSearch;
  /** Where a place already is in the trip, in words, if it's there. */
  whereIs?: (place: FoundPlace) => string | null;
  onChoose: (place: FoundPlace) => void;
  /** Leave this out if only a real place will do. */
  onChooseName?: (name: string) => void;
  onRetry: (words: string) => void;
};

/** What a search found, with who it's from, or what went wrong. */
export function SearchResults({
  title,
  verb,
  hint = '',
  tip,
  search,
  whereIs,
  onChoose,
  onChooseName,
  onRetry,
}: Props) {
  const colors = useColors();
  const places = search.status === 'done' ? search.places : [];
  const isOver = search.status === 'done' || search.status === 'failed';

  return (
    <View style={styles.results}>
      <ListCard title={title}>
        <Text role="status" style={[text.footnote, styles.status, { color: colors.secondaryText }]}>
          {search.status === 'off' ? hint : messageFor(search, tip)}
        </Text>
        {search.status === 'failed' && (
          <View style={styles.retry}>
            <Button label="Try again" onPress={() => onRetry(search.words)} />
          </View>
        )}
        {places.map((place, index) => (
          <ResultRow
            key={place.id}
            verb={verb}
            name={place.name}
            detail={place.detail}
            already={whereIs?.(place)}
            isLast={!onChooseName && index === places.length - 1}
            onPress={() => onChoose(place)}
          />
        ))}
        {isOver && onChooseName && (
          <ResultRow
            verb={verb}
            name={`“${search.words}” by name`}
            detail="No pin on the map"
            isLast
            onPress={() => onChooseName(search.words)}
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

function messageFor(search: Exclude<PlaceSearch, { status: 'off' }>, tip: string): string {
  if (search.status === 'searching') return 'Searching…';
  if (search.status === 'failed') return `${whyItFailed(search)} You can try again in a minute.`;
  return search.places.length > 0
    ? count(search.places.length, 'place')
    : `Nothing found for “${search.words}”. Check the spelling, or ${tip}.`;
}

function whyItFailed({ problem, code }: Extract<PlaceSearch, { status: 'failed' }>): string {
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
  verb: Props['verb'];
  name: string;
  detail: string;
  already?: string | null;
  isLast?: boolean;
  onPress: () => void;
};

function ResultRow({ verb, name, detail, already, isLast = false, onPress }: RowProps) {
  const colors = useColors();
  const small = [text.footnote, { color: colors.secondaryText }];

  return (
    <Pressable
      role="button"
      aria-label={[`${verb} ${name}`, detail, already].filter(Boolean).join(', ')}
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
      <Text style={[text.headline, { color: colors.accent }]}>{verb}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  results: { marginTop: spacing.s },
  status: { marginHorizontal: spacing.m, paddingVertical: spacing.s },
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
