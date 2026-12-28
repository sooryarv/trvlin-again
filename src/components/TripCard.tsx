import { StyleSheet, Text, View } from 'react-native';

import { spacing, text, useColors } from '@/theme';

type Props = {
  name: string;
  dates: string;
  days: number;
  places: number;
  /** A short word stamped in the corner. */
  stamp?: string;
};

/** A trip at a glance, laid out a little like a boarding pass. */
export function TripCard({ name, dates, days, places, stamp }: Props) {
  const colors = useColors();

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
      <View style={styles.row}>
        <Text role="heading" aria-level={2} style={[text.title, { color: colors.text }]}>
          {name}
        </Text>
        {stamp && (
          <View style={[styles.stamp, { borderColor: colors.accent }]}>
            <Text style={[text.footnote, styles.stampText, { color: colors.accent }]}>{stamp}</Text>
          </View>
        )}
      </View>

      <View style={[styles.trail, { borderColor: colors.line }]} />

      <View style={styles.row}>
        <Detail label="Dates" value={dates} />
        <Detail label="Days" value={String(days)} />
        <Detail label="Places" value={String(places)} />
      </View>
    </View>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  const colors = useColors();

  return (
    <View>
      <Text style={[text.footnote, { color: colors.secondaryText }]}>{label}</Text>
      <Text style={[text.headline, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.m, gap: spacing.m, borderRadius: 16, borderWidth: 1 },
  // Wraps instead of squeezing when the reader uses large text.
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: spacing.l,
    rowGap: spacing.s,
  },
  trail: { borderTopWidth: 2, borderStyle: 'dashed' },
  stamp: {
    paddingHorizontal: spacing.s,
    borderWidth: 2,
    borderRadius: 6,
    transform: [{ rotate: '-4deg' }],
  },
  stampText: { fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
});
