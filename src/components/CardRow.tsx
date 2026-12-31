import { Link, useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { iconSize, MIN_TOUCH, spacing, text, useColors } from '@/theme';

type Props = {
  label: string;
  detail?: string;
  /** Right under the card's title, which already has a line. */
  isFirst?: boolean;
} & (
  | { onPress: () => void; href?: undefined }
  /** Leads to another website, in a new tab. */
  | { onPress?: undefined; href: Href }
);

/** A line in a card that you can tap, as wide as the card. */
export function CardRow({ label, detail, isFirst, onPress, href }: Props) {
  const colors = useColors();
  const line = [styles.row, { borderColor: colors.line }, isFirst && styles.first];
  const words = (
    <>
      <Text style={[text.body, { color: colors.accent }]}>{label}</Text>
      {detail && (
        <Text style={[text.footnote, { color: colors.secondaryText }]}>{`\n${detail}`}</Text>
      )}
    </>
  );

  if (href) {
    return (
      <Link href={href} target="_blank" style={line}>
        {words}
      </Link>
    );
  }
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={({ pressed }) => [line, pressed && styles.pressed]}
    >
      <Text>{words}</Text>
    </Pressable>
  );
}

type PageRowProps = {
  label: string;
  /** What it's set to now. */
  value: string;
  isFirst?: boolean;
  to: Href;
};

/** A line in a card that leads to a page of its own, as in the iPhone's Settings. */
export function PageRow({ label, value, isFirst, to }: PageRowProps) {
  const router = useRouter();
  const colors = useColors();

  return (
    <Pressable
      role="button"
      aria-label={`${label}, ${value}`}
      onPress={() => router.push(to)}
      style={({ pressed }) => [
        styles.row,
        styles.page,
        { borderColor: colors.line },
        isFirst && styles.first,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.setting}>
        <Text style={[text.body, { color: colors.text }]}>{label}</Text>
        <Text style={[text.body, { color: colors.secondaryText }]}>{value}</Text>
      </View>
      <Chevron />
    </Pressable>
  );
}

/** Points at what's next, or down at what can be opened. */
export function Chevron({ turn = 45 }: { turn?: number }) {
  const { secondaryText } = useColors();
  const transform = [{ rotate: `${turn}deg` }];
  return <View style={[styles.chevron, { borderColor: secondaryText, transform }]} />;
}

const styles = StyleSheet.create({
  row: {
    justifyContent: 'center',
    minHeight: MIN_TOUCH + spacing.xs,
    paddingHorizontal: spacing.m,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  first: { borderTopWidth: 0 },
  page: { flexDirection: 'row', alignItems: 'center', gap: spacing.m },
  // With large text, what it's set to goes on its own line.
  setting: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: spacing.m,
  },
  // Two sides of a small square.
  chevron: {
    flexShrink: 0,
    width: iconSize(9),
    height: iconSize(9),
    borderTopWidth: iconSize(2),
    borderRightWidth: iconSize(2),
  },
  pressed: { opacity: 0.6 },
});
