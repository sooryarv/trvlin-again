import { Link } from 'expo-router';
import type { Href } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { MIN_TOUCH, spacing, text, useColors } from '@/theme';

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

const styles = StyleSheet.create({
  row: {
    justifyContent: 'center',
    minHeight: MIN_TOUCH + spacing.xs,
    paddingHorizontal: spacing.m,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  first: { borderTopWidth: 0 },
  pressed: { opacity: 0.6 },
});
