import { useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { MIN_TOUCH, useColors } from '@/theme';

import { GearIcon } from './icons';

/** The cog wheel at the top left of the trip list. */
export function SettingsButton() {
  const router = useRouter();
  const { accent } = useColors();

  return (
    <Pressable
      role="button"
      aria-label="Settings"
      onPress={() => router.push('/settings')}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <GearIcon color={accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // The wheel lines up with the words below it, and the space around it can be tapped too.
  button: {
    alignItems: 'flex-start',
    justifyContent: 'center',
    minWidth: MIN_TOUCH,
    minHeight: MIN_TOUCH,
  },
  pressed: { opacity: 0.6 },
});
