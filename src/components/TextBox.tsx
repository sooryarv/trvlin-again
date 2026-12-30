import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MIN_TOUCH, spacing, text, textSize, useColors } from '@/theme';

import { Button } from './Button';
import { useFocusBack } from './useFocusBack';

type Props = {
  title: string;
  /** What VoiceOver calls the box, when the title alone isn't clear enough. */
  accessibilityLabel?: string;
  /** What the field is called, and an example of what to type there. */
  field: string;
  example?: string;
  value: string;
  /** The most characters it takes. The box then shows how many are used. */
  limit?: number;
  /** Whether an empty field is a real answer. Otherwise it keeps what was there. */
  canBeEmpty?: boolean;
  onSave: (value: string) => void;
  onClose: () => void;
};

/** A small box for one short text. It sits near the top, clear of the keyboard. */
export function TextBox({
  title,
  accessibilityLabel = title,
  field,
  example,
  value,
  limit,
  canBeEmpty = false,
  onSave,
  onClose,
}: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  useFocusBack();
  const [draft, setDraft] = useState(value);

  function save() {
    const next = draft.trim();
    if ((next || canBeEmpty) && next !== value) onSave(next);
    onClose();
  }

  return (
    <Modal
      transparent
      animationType="fade"
      aria-label={accessibilityLabel}
      onRequestClose={onClose}
    >
      <View style={[styles.screen, { paddingTop: insets.top + spacing.xl }]}>
        <View style={[styles.box, { backgroundColor: colors.card }]}>
          <Text role="heading" aria-level={2} style={[text.title, { color: colors.text }]}>
            {title}
          </Text>
          <TextInput
            aria-label={field}
            placeholder={example}
            placeholderTextColor={colors.secondaryText}
            maxLength={limit}
            autoFocus
            selectTextOnFocus
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={save}
            enterKeyHint="done"
            style={[
              text.body,
              styles.field,
              { color: colors.text, borderColor: colors.line, backgroundColor: colors.background },
            ]}
          />
          <View style={styles.buttons}>
            {limit !== undefined && (
              <Text style={[text.footnote, styles.used, { color: colors.secondaryText }]}>
                {draft.length} of {limit}
              </Text>
            )}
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
  field: {
    minHeight: MIN_TOUCH + spacing.xs,
    paddingHorizontal: spacing.m,
    borderWidth: 1,
    borderRadius: 10,
  },
  buttons: {
    flexDirection: 'row',
    // With large text, the count gets its own line.
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    columnGap: spacing.l,
  },
  used: { flexGrow: 1, flexBasis: textSize(60) },
});
