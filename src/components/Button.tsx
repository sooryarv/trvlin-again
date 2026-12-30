import type { ComponentType } from 'react';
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
  /** Sits before the words. */
  icon?: ComponentType<{ color: string }>;
};

/** A button with words, always tall enough to tap. */
export function Button({
  label,
  onPress,
  kind = 'plain',
  accessibilityLabel,
  bold,
  icon: Icon,
}: Props) {
  const colors = useColors();
  const isFilled = kind === 'filled';
  const color = isFilled ? colors.onAccent : colors.accent;

  return (
    <Pressable
      role="button"
      aria-label={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isFilled && [styles.filled, { backgroundColor: colors.accent }],
        Icon && styles.withIcon,
        pressed && styles.pressed,
      ]}
    >
      {Icon && <Icon color={color} />}
      <Text
        style={[
          bold || isFilled ? text.headline : text.body,
          styles.label,
          Icon && styles.besideIcon,
          { color },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: MIN_TOUCH,
    minHeight: MIN_TOUCH,
    // Very large words go onto a second line instead of off the screen.
    maxWidth: '100%',
    justifyContent: 'center',
  },
  filled: { paddingHorizontal: spacing.l, paddingVertical: spacing.s, borderRadius: 14 },
  withIcon: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  pressed: { opacity: 0.6 },
  label: { textAlign: 'center' },
  besideIcon: { flexShrink: 1 },
});
