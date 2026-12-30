import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { paperMarks } from '@/paper';
import { spacing, text, useColors } from '@/theme';

type Props = {
  title: string;
  /** Goes right beside the title, and moves the small text to its own line. */
  beside?: ReactNode;
  /** Small text at the other end of the title. */
  note?: ReactNode;
  /** On the website, notes about the card that other code can find it by. */
  data?: Record<string, string>;
  /** Told how far down the card its list begins. */
  onListStart?: (y: number) => void;
  children: ReactNode;
};

/** A titled card with a list in it. Rows reach both edges, so they set themselves in. */
export function ListCard({ title, beside, note, data, onListStart, children }: Props) {
  const colors = useColors();
  const heading = (
    <Text role="heading" aria-level={2} style={[text.title, { color: colors.text }]}>
      {title}
    </Text>
  );

  return (
    <View
      {...{ dataSet: { ...paperMarks.card.dataSet, ...data } }}
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
    >
      <View
        onLayout={({ nativeEvent: { layout } }) => onListStart?.(layout.y + layout.height)}
        style={[styles.heading, { borderColor: colors.line }]}
      >
        {beside ? (
          <View style={styles.titleLine}>
            {heading}
            {beside}
          </View>
        ) : (
          heading
        )}
        {note && <Text style={[text.footnote, { color: colors.secondaryText }]}>{note}</Text>}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  titleLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: spacing.m,
    width: '100%',
  },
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
});
