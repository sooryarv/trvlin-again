import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { MIN_TOUCH, spacing, text, textSize, useColors } from '@/theme';
import { hasLocation } from '@/trips';
import type { Stop } from '@/trips';

import { ActionSheet } from './ActionSheet';
import { DayFacts } from './DayFacts';
import { dayInAddress, dayName } from './dayNames';
import type { Day, Facts } from './dayNames';
import { DragHandle, useRoom } from './DragList';
import { DayIcon, TrashIcon } from './icons';
import { ListCard } from './ListCard';
import { otherDays, removePlace, upAndDown } from './placeActions';
import { StopBadge } from './StopBadge';
import { SwipeRow } from './SwipeRow';

type Props = {
  day: Day;
  /** The date and the trail length. */
  facts: Facts;
  /** What the day is about, in someone's own words. Empty if they wrote nothing. */
  note: string;
  /** Asked to change the note. Leave this out where it's only for reading. */
  onNote?: () => void;
  stops: Stop[];
  /** Every day of the trip, for moving a place to another one. */
  days: Day[];
  /** The place picked on the map, if there is one. */
  chosenId?: string | null;
  /** Leave this out for a list that's only for reading. */
  onAdd?: (name: string) => void;
  onChoose: (stop: Stop) => void;
  /** The place that's swiped open. There's one at most, even across days. */
  swipedId: string | null;
  onSwipe: (id: string | null) => void;
  /** Told how far down the section its places begin, and how tall each one is. */
  onListStart?: (y: number) => void;
  onRowLayout?: (stop: Stop, height: number) => void;
};

/** One day of a trip, or Maybe, as a card: its places in order, and a line for adding more. */
export function DaySection({
  day,
  facts,
  note,
  onNote,
  stops,
  days,
  chosenId = null,
  onAdd,
  onChoose,
  swipedId,
  onSwipe,
  onListStart,
  onRowLayout,
}: Props) {
  const colors = useColors();
  const room = useRoom(day);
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
    <ListCard
      title={dayName(day)}
      beside={(note || onNote) && <Note day={dayName(day)} note={note} onPress={onNote} />}
      note={<DayFacts facts={facts} />}
      data={{ day: dayInAddress(day) }}
      onListStart={onListStart}
    >
      {stops.map((stop, index) => {
        const label = (
          <PlaceLabel
            stop={stop}
            number={pinned.indexOf(stop.id) + 1}
            isChosen={stop.id === chosenId}
          />
        );
        return (
          <SwipeRow
            key={stop.id}
            data={{ stop: stop.id }}
            isOpen={stop.id === swipedId}
            onSwipe={(isOpen) => onSwipe(isOpen ? stop.id : null)}
            actions={[
              {
                label: 'Move',
                accessibilityLabel: `Move ${stop.name}`,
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
            onLayout={(height) => onRowLayout?.(stop, height)}
            outerStyle={[room.before(index), room.lifted(stop)]}
            style={[
              styles.row,
              { borderColor: colors.line },
              // The edge of the card already ends the list.
              !onAdd && index === stops.length - 1 && styles.last,
              stop.id === chosenId && [styles.chosen, { backgroundColor: colors.background }],
            ]}
          >
            {label}
            <DragHandle stop={stop} isOff={stop.id === swipedId}>
              {label}
            </DragHandle>
          </SwipeRow>
        );
      })}
      <View style={room.before(stops.length)} />
      {onAdd && <AddLine to={dayName(day)} isFirst={stops.length === 0} onAdd={onAdd} />}
      {!onAdd && stops.length === 0 && (
        <Text style={[text.body, styles.nothing, { color: colors.secondaryText }]}>
          No places yet
        </Text>
      )}
      {moving && (
        <ActionSheet
          title={`Move ${moving.name}`}
          actions={[...upAndDown(moving, stops.length), ...otherDays(moving, days, dayName)]}
          onClose={() => setMoving(null)}
        />
      )}
    </ListCard>
  );
}

type NoteProps = { day: string; note: string; onPress?: () => void };

/** What a day is about, beside its title. Tap it to change it. */
function Note({ day, note, onPress }: NoteProps) {
  const colors = useColors();
  const words = (
    <Text style={[text.body, { color: note ? colors.text : colors.secondaryText }]}>
      {note || 'Add a note'}
    </Text>
  );
  if (!onPress) return <View style={styles.beside}>{words}</View>;

  return (
    <Pressable
      role="button"
      aria-label={note ? `${note}, note for ${day}` : `Add a note to ${day}`}
      onPress={onPress}
      style={({ pressed }) => [styles.note, pressed && styles.pressed]}
    >
      {words}
    </Pressable>
  );
}

type LabelProps = { stop: Stop; number: number; isChosen: boolean };

/** A place's mark and name. With very large text, the name goes underneath and gets the whole width. */
function PlaceLabel({ stop, number, isChosen }: LabelProps) {
  const colors = useColors();

  return (
    <View style={styles.label}>
      <StopBadge number={number} isMaybe={stop.day === null} />
      <View style={styles.name}>
        <Text style={[isChosen ? text.headline : text.body, { color: colors.text }]}>
          {stop.name}
        </Text>
        {!hasLocation(stop) && (
          <Text style={[text.footnote, { color: colors.secondaryText }]}>No pin</Text>
        )}
      </View>
    </View>
  );
}

type AddLineProps = {
  to: string;
  /** There's nothing above it to line up with. */
  isFirst: boolean;
  onAdd: (name: string) => void;
};

/** Type a name and press return. The line stays ready for the next one. */
function AddLine({ to, isFirst, onAdd }: AddLineProps) {
  const colors = useColors();
  const [name, setName] = useState('');

  function add() {
    if (name.trim()) onAdd(name.trim());
    setName('');
  }

  return (
    <View style={styles.addRow}>
      {!isFirst && <View style={styles.indent} />}
      <TextInput
        aria-label={`Add a place to ${to}`}
        placeholder="Add by name"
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
  label: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: spacing.m,
    rowGap: spacing.xs,
  },
  // Room for a long word, like "Monastery". Without it, this wraps to the next line.
  name: { flexGrow: 1, flexShrink: 1, flexBasis: textSize(105) },
  // The same for the note, which then goes under the title.
  beside: { flexGrow: 1, flexShrink: 1, flexBasis: textSize(105) },
  // Tall enough to tap, by reaching into the space around the title.
  note: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: textSize(105),
    justifyContent: 'center',
    minHeight: MIN_TOUCH,
    paddingVertical: spacing.s,
    marginVertical: -spacing.s,
  },
  pressed: { opacity: 0.6 },
  addRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.m,
    marginHorizontal: spacing.m,
  },
  // As wide as a badge, so the line starts under the names, wherever they are.
  indent: { width: textSize(28) },
  add: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: textSize(105),
    minWidth: 0,
    minHeight: MIN_TOUCH + spacing.xs,
  },
});
