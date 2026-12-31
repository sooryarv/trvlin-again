import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { MIN_TOUCH, spacing, text, useColors } from '@/theme';

type Props<T> = {
  /** What the choice is about, for VoiceOver. */
  title: string;
  options: { value: T; label: string }[];
  value: T;
  onPick: (value: T) => void;
};

/** A few choices side by side, of which one is on. Apple calls this a segmented control. */
export function Segments<T extends string>({ title, options, value, onPick }: Props<T>) {
  const colors = useColors();

  return (
    <View
      role="group"
      aria-label={title}
      style={[styles.track, { backgroundColor: colors.background, borderColor: colors.line }]}
    >
      {options.map((option) => {
        const isOn = option.value === value;
        return (
          <Pressable
            key={option.value}
            role="button"
            {...isPressed(isOn)}
            onPress={() => onPick(option.value)}
            style={[styles.segment, isOn && { backgroundColor: colors.text }]}
          >
            <Text
              style={[
                isOn ? text.headline : text.body,
                styles.label,
                { color: isOn ? colors.background : colors.text },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Each platform has its own way to say that a button is on. */
const isPressed = (isOn: boolean): object =>
  Platform.OS === 'web' ? { 'aria-pressed': isOn } : { 'aria-selected': isOn };

const styles = StyleSheet.create({
  // With very large text, a word that has no room beside the other goes on its own line.
  track: { flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1, borderRadius: 14 },
  segment: {
    flexGrow: 1,
    flexBasis: '40%',
    ...(Platform.OS === 'web' && ({ minWidth: 'min-content' } as object)),
    justifyContent: 'center',
    minHeight: MIN_TOUCH,
    paddingHorizontal: spacing.s,
    borderRadius: 13,
  },
  label: { textAlign: 'center' },
});
