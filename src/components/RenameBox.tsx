import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MIN_TOUCH, spacing, text, useColors } from '@/theme';

import { Button } from './Button';

type Props = { name: string; onSave: (name: string) => void; onClose: () => void };

/** A small box for changing a name. It sits near the top, clear of the keyboard. */
export function RenameBox({ name, onSave, onClose }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(name);

  function save() {
    const next = draft.trim();
    // An empty box keeps the old name, because every place needs one.
    if (next && next !== name) onSave(next);
    onClose();
  }

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top + spacing.xl }]}>
        <View
          role="dialog"
          aria-modal
          aria-label={`Rename ${name}`}
          style={[styles.box, { backgroundColor: colors.card }]}
        >
          <Text role="heading" style={[text.title, { color: colors.text }]}>
            Rename
          </Text>
          <TextInput
            aria-label="Name"
            autoFocus
            selectTextOnFocus
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={save}
            enterKeyHint="done"
            style={[
              text.body,
              styles.name,
              { color: colors.text, borderColor: colors.line, backgroundColor: colors.background },
            ]}
          />
          <View style={styles.buttons}>
            <Button label="Cancel" onPress={onClose} />
            <Button label="Save" bold onPress={save} />
          </View>
        </View>
        {/* Cancel does the same thing, so VoiceOver and keyboards can skip this one. It comes
            last because the website moves to the first thing it finds when this opens. */}
        <Pressable aria-hidden tabIndex={-1} onPress={onClose} style={styles.behind} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', paddingHorizontal: spacing.m },
  behind: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0, 0, 0, 0.4)' },
  box: {
    zIndex: 1,
    gap: spacing.m,
    width: '100%',
    maxWidth: 420,
    padding: spacing.m,
    paddingBottom: spacing.s,
    borderRadius: 18,
  },
  name: {
    minHeight: MIN_TOUCH + spacing.xs,
    paddingHorizontal: spacing.m,
    borderWidth: 1,
    borderRadius: 10,
  },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.l },
});
