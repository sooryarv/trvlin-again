import { StyleSheet, Text, View } from 'react-native';

import { iconSize, spacing, text, useColors } from '@/theme';

import { RoundButton } from './RoundButton';

type Props = {
  /** Where it leads. VoiceOver says it, and so do people who control their phone by voice. */
  to: string;
  onPress: () => void;
  /** Shows where it leads too, for a page where that changes. */
  hasName?: boolean;
};

/** A back button that floats over a full-screen map or globe. */
export function BackButton({ to, onPress, hasName = false }: Props) {
  const colors = useColors();
  const ink = hasName ? colors.accent : colors.text;

  return (
    <RoundButton label={`Back to ${to}`} onPress={onPress}>
      <View style={[styles.inside, hasName && styles.beside]}>
        <View style={[styles.chevron, { borderColor: ink }]} />
        {hasName && <Text style={[text.body, { color: ink }]}>{to}</Text>}
      </View>
    </RoundButton>
  );
}

const styles = StyleSheet.create({
  inside: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  beside: { paddingLeft: spacing.xs, paddingRight: spacing.m },
  // Two sides of a small square, turned to point left.
  chevron: {
    width: iconSize(12),
    height: iconSize(12),
    marginLeft: 5,
    borderLeftWidth: iconSize(2.5),
    borderBottomWidth: iconSize(2.5),
    transform: [{ rotate: '45deg' }],
  },
});
