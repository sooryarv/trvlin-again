import { Pressable, StyleSheet, Text } from 'react-native';

import { MIN_TOUCH, spacing, text, useColors } from '@/theme';

type Props = {
  label: string;
  onPress: () => void;
  /** `filled` is for the one main action on a screen. */
  kind?: 'filled' | 'plain';
  /** What VoiceOver reads, when the label alone isn't clear enough. */
  accessibilityLabel?: string;
  bold?: boolean;
};

/** A button with words, always tall enough to tap. */
export function Button({ label, onPress, kind = 'plain', accessibilityLabel, bold }: Props) {
  const colors = useColors();
  const isFilled = kind === 'filled';

  return (
    <Pressable
      role="button"
      aria-label={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isFilled && [styles.filled, { backgroundColor: colors.accent }],
        pressed && styles.pressed,
      ]}
    >
      <Text
        style={[
          bold || isFilled ? text.headline : text.body,
          styles.label,
          { color: isFilled ? colors.onAccent : colors.accent },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minWidth: MIN_TOUCH, minHeight: MIN_TOUCH, justifyContent: 'center' },
  filled: { paddingHorizontal: spacing.l, paddingVertical: spacing.s, borderRadius: 14 },
  pressed: { opacity: 0.6 },
  label: { textAlign: 'center' },
});
