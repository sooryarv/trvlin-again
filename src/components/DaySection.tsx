import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { MIN_TOUCH, spacing, text, textSize, useColors } from '@/theme';
import { hasLocation } from '@/trips';
import type { Stop } from '@/trips';

import { StopBadge } from './StopBadge';

type Props = {
  title: string;
  /** Small text beside the title, like the date and the trail length. */
  note: string;
  stops: Stop[];
  isMaybe?: boolean;
  /** The place picked on the map, if there is one. */
  chosenId?: string | null;
  /** Leave this out for a list that's only for reading. */
  onAdd?: (name: string) => void;
  onChoose: (stop: Stop) => void;
  /** Told how far down the section each place is. */
  onRowLayout?: (stop: Stop, y: number) => void;
};

/** One day of a trip, or Maybe, as a card: its places in order, and a line for adding more. */
export function DaySection({
  title,
  note,
  stops,
  isMaybe = false,
  chosenId = null,
  onAdd,
  onChoose,
  onRowLayout,
}: Props) {
  const colors = useColors();
  // Only places with a pin count, so the numbers match the map.
  const pinned = stops.filter(hasLocation).map(({ id }) => id);

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
      <View style={[styles.heading, { borderColor: colors.line }]}>
        <Text role="heading" aria-level={2} style={[text.title, { color: colors.text }]}>
          {title}
        </Text>
        <Text style={[text.footnote, { color: colors.secondaryText }]}>{note}</Text>
      </View>

      {stops.map((stop, index) => (
        <Pressable
          key={stop.id}
          role="button"
          aria-current={stop.id === chosenId || undefined}
          onPress={() => onChoose(stop)}
          onLayout={({ nativeEvent }) => onRowLayout?.(stop, nativeEvent.layout.y)}
          style={({ pressed }) => [
            styles.row,
            { borderColor: colors.line },
            // The edge of the card already ends the list.
            !onAdd && index === stops.length - 1 && styles.last,
            stop.id === chosenId && [styles.chosen, { backgroundColor: colors.background }],
            pressed && styles.pressed,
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
        </Pressable>
      ))}
      {onAdd && <AddLine to={title} onAdd={onAdd} />}
      {!onAdd && stops.length === 0 && (
        <Text style={[text.body, styles.nothing, { color: colors.secondaryText }]}>
          No places yet
        </Text>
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
  card: {
    paddingTop: spacing.m,
    paddingHorizontal: spacing.m,
    paddingBottom: spacing.xs,
    borderWidth: 1,
    borderRadius: 14,
  },
  heading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: spacing.m,
    paddingBottom: spacing.s,
    borderBottomWidth: 2,
    borderStyle: 'dashed',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    minHeight: 60,
    paddingVertical: spacing.s,
    borderBottomWidth: 1,
  },
  last: { borderBottomWidth: 0 },
  pressed: { opacity: 0.6 },
  // Reaches past the text on both sides, without moving it.
  chosen: { marginHorizontal: -spacing.s, paddingHorizontal: spacing.s, borderRadius: 10 },
  nothing: { paddingVertical: spacing.m },
  words: { flex: 1 },
  addRow: { flexDirection: 'row', gap: spacing.m },
  // As wide as a badge, so the line starts under the names.
  indent: { width: textSize(28) },
  add: { flex: 1, minHeight: MIN_TOUCH + spacing.xs },
});
