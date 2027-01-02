import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { MIN_TOUCH, useColors } from '@/theme';

type Props = {
  /** What VoiceOver says. */
  label: string;
  onPress: () => void;
  children: ReactNode;
};

/** A round button that floats over a full-screen map or globe. */
export function RoundButton({ label, onPress, children }: Props) {
  const colors = useColors();

  return (
    <Pressable
      role="button"
      aria-label={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colors.card, opacity: pressed ? 0.6 : 1 },
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: MIN_TOUCH,
    minHeight: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    boxShadow: '0 2px 12px rgba(0, 0, 0, 0.2)',
  },
});
