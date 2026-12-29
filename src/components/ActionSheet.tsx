import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MIN_TOUCH, spacing, text, useColors } from '@/theme';

import { useFocusBack } from './useFocusBack';

export type Action = { label: string; onPress: () => void; isDestructive?: boolean };

type Props = { title: string; actions: Action[]; onClose: () => void };

/** A list of choices that comes up from the bottom, as on an iPhone. */
export function ActionSheet({ title, actions, onClose }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  useFocusBack();

  return (
    // It fades instead of sliding, so it suits Reduce Motion as well.
    <Modal transparent animationType="fade" aria-label={title} onRequestClose={onClose}>
      <View style={styles.screen}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.card, paddingBottom: insets.bottom + spacing.s },
          ]}
        >
          <ScrollView>
            {/* It scrolls too, so a long name in large text always leaves room for the choices. */}
            <Text
              role="heading"
              aria-level={2}
              style={[text.title, styles.title, { color: colors.text }]}
            >
              {title}
            </Text>
            {actions.map(({ label, onPress, isDestructive }) => (
              <Pressable
                key={label}
                role="button"
                onPress={() => {
                  onClose();
                  onPress();
                }}
                style={({ pressed }) => [
                  styles.action,
                  { borderColor: colors.line },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[text.body, { color: isDestructive ? colors.accent : colors.text }]}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <Pressable
            role="button"
            onPress={onClose}
            style={({ pressed }) => [
              styles.action,
              { borderColor: colors.line },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[text.headline, { color: colors.text }]}>Cancel</Text>
          </Pressable>
        </View>
        {/* Cancel does the same thing, so VoiceOver and keyboards can skip this one. It comes
            last because the website moves to the first thing it finds when this opens. */}
        <Pressable aria-hidden tabIndex={-1} onPress={onClose} style={styles.behind} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  behind: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0, 0, 0, 0.4)' },
  sheet: {
    zIndex: 1,
    width: '100%',
    maxWidth: 640,
    maxHeight: '85%',
    paddingTop: spacing.m,
    paddingHorizontal: spacing.m,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  title: { paddingBottom: 12 },
  action: {
    justifyContent: 'center',
    minHeight: MIN_TOUCH + spacing.xs,
    paddingVertical: spacing.s,
    borderTopWidth: 1,
  },
  pressed: { opacity: 0.6 },
});
