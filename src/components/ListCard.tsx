import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { spacing, text, useColors } from '@/theme';

type Props = {
  title: string;
  /** Small text beside the title. */
  note?: string;
  children: ReactNode;
};

/** A titled card with a list in it. Rows reach both edges, so they set themselves in. */
export function ListCard({ title, note, children }: Props) {
  const colors = useColors();

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
      <View style={[styles.heading, { borderColor: colors.line }]}>
        <Text role="heading" aria-level={2} style={[text.title, { color: colors.text }]}>
          {title}
        </Text>
        {note && <Text style={[text.footnote, { color: colors.secondaryText }]}>{note}</Text>}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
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
