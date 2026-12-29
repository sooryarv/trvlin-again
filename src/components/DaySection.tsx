import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { MIN_TOUCH, spacing, text, textSize, useColors } from '@/theme';
import { hasLocation } from '@/trips';
import type { Stop } from '@/trips';

import { ActionSheet } from './ActionSheet';
import { dayName } from './dayNames';
import type { Day } from './dayNames';
import { DayIcon, TrashIcon } from './icons';
import { otherDays, removePlace } from './placeActions';
import { StopBadge } from './StopBadge';
import { SwipeRow } from './SwipeRow';

type Props = {
  title: string;
  /** Small text beside the title, like the date and the trail length. */
  note: string;
  stops: Stop[];
  /** Every day of the trip, for moving a place to another one. */
  days: Day[];
  isMaybe?: boolean;
  /** The place picked on the map, if there is one. */
  chosenId?: string | null;
  /** Leave this out for a list that's only for reading. */
  onAdd?: (name: string) => void;
  onChoose: (stop: Stop) => void;
  /** The place that's swiped open. There's one at most, even across days. */
  swipedId: string | null;
  onSwipe: (id: string | null) => void;
  /** Told how far down the section each place is. */
  onRowLayout?: (stop: Stop, y: number) => void;
};

/** One day of a trip, or Maybe, as a card: its places in order, and a line for adding more. */
export function DaySection({
  title,
  note,
  stops,
  days,
  isMaybe = false,
  chosenId = null,
  onAdd,
  onChoose,
  swipedId,
  onSwipe,
  onRowLayout,
}: Props) {
  const colors = useColors();
  const [moving, setMoving] = useState<Stop | null>(null);
  // Only places with a pin count, so the numbers match the map.
  const pinned = stops.filter(hasLocation).map(({ id }) => id);

  function press(stop: Stop) {
    // As on an iPhone, a tap anywhere else only closes the open one.
    if (swipedId !== null) onSwipe(null);
    // On the map there's no menu, so a second tap does what a swipe would.
    else if (stop.id === chosenId) onSwipe(stop.id);
    else onChoose(stop);
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
      <View style={[styles.heading, { borderColor: colors.line }]}>
        <Text role="heading" aria-level={2} style={[text.title, { color: colors.text }]}>
          {title}
        </Text>
        <Text style={[text.footnote, { color: colors.secondaryText }]}>{note}</Text>
      </View>

      {stops.map((stop, index) => (
        <SwipeRow
          key={stop.id}
          isOpen={stop.id === swipedId}
          onSwipe={(isOpen) => onSwipe(isOpen ? stop.id : null)}
          actions={[
            {
              label: 'Move',
              accessibilityLabel: `Move ${stop.name} to another day`,
              icon: DayIcon,
              onPress: () => setMoving(stop),
            },
            {
              label: 'Remove',
              accessibilityLabel: `Remove ${stop.name} from the trip`,
              icon: TrashIcon,
              onPress: () => removePlace(stop),
              isDestructive: true,
            },
          ]}
          isCurrent={stop.id === chosenId}
          canTapOpen={stop.id === chosenId}
          onPress={() => press(stop)}
          onLayout={(y) => onRowLayout?.(stop, y)}
          style={[
            styles.row,
            { borderColor: colors.line },
            // The edge of the card already ends the list.
            !onAdd && index === stops.length - 1 && styles.last,
            stop.id === chosenId && [styles.chosen, { backgroundColor: colors.background }],
          ]}
        >
          <StopBadge number={pinned.indexOf(stop.id) + 1} isMaybe={isMaybe} />
          <View style={styles.words}>
            <Text style={[stop.id === chosenId ? text.headline : text.body, { color: colors.text }]}>
              {stop.name}
            </Text>
            {!hasLocation(stop) && (
              <Text style={[text.footnote, { color: colors.secondaryText }]}>No pin</Text>
            )}
          </View>
        </SwipeRow>
      ))}
      {onAdd && <AddLine to={title} onAdd={onAdd} />}
      {!onAdd && stops.length === 0 && (
        <Text style={[text.body, styles.nothing, { color: colors.secondaryText }]}>
          No places yet
        </Text>
      )}
      {moving && (
        <ActionSheet
          title={`Move ${moving.name}`}
          actions={otherDays(moving, days, dayName)}
          onClose={() => setMoving(null)}
        />
      )}
    </View>
  );
}

/** Type a name and press return. The line stays ready for the next one. */
function AddLine({ to, onAdd }: { to: string; onAdd: (name: string) => void }) {
  const colors = useColors();
  const [name, setName] = useState('');

  function add() {
    if (name.trim()) onAdd(name.trim());
    setName('');
  }

  return (
    <View style={styles.addRow}>
      <View style={styles.indent} />
      <TextInput
        aria-label={`Add a place to ${to}`}
        placeholder="Add a place"
        placeholderTextColor={colors.secondaryText}
        value={name}
        onChangeText={setName}
        onSubmitEditing={add}
        // Tapping away keeps what was typed, instead of quietly losing it.
        onBlur={add}
        // Stay here after return. Phone apps and the website each have their own name for it.
        submitBehavior="submit"
        blurOnSubmit={false}
        enterKeyHint="done"
        style={[text.body, styles.add, { color: colors.text }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Rows reach both edges, so the buttons behind them do too. Everything else is set in.
  card: {
    paddingTop: spacing.m,
    paddingBottom: spacing.xs,
    borderWidth: 1,
    borderRadius: 14,
    // Keeps the last row inside the rounded corners.
    overflow: 'hidden',
  },
  heading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: spacing.m,
    marginHorizontal: spacing.m,
    paddingBottom: spacing.s,
    borderBottomWidth: 2,
    borderStyle: 'dashed',
  },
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
  // Reaches past the text on both sides, without moving it.
  chosen: { marginHorizontal: spacing.s, paddingHorizontal: spacing.s, borderRadius: 10 },
  nothing: { paddingVertical: spacing.m, marginHorizontal: spacing.m },
  words: { flex: 1 },
  addRow: { flexDirection: 'row', gap: spacing.m, marginHorizontal: spacing.m },
  // As wide as a badge, so the line starts under the names.
  indent: { width: textSize(28) },
  add: { flex: 1, minHeight: MIN_TOUCH + spacing.xs },
});
