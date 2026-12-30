import { useRef } from 'react';
import type { ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { TextStyle } from 'react-native';

import { paperMarks } from '@/paper';
import { MIN_TOUCH, spacing, text, useColors } from '@/theme';

import { MenuIcon } from './icons';
import { usePageOnTop } from './usePageOnTop';

type Props = {
  children: string;
  /** For pages with only a short message on them. */
  isSmall?: boolean;
  isCentered?: boolean;
  /** For a page that shows what it is without words, like a map. VoiceOver still says it. */
  isHidden?: boolean;
  /** The browser's own name for the page, if it isn't the same. */
  tab?: string;
  /** Makes the name a button, for a menu with what you can do with the whole page. */
  menu?: { accessibilityLabel: string; onOpen: () => void };
};

/**
 * The name of a page. Every page has exactly one. The browser shows it on the tab and in
 * the history, and VoiceOver says it when the page opens.
 */
export function PageTitle({
  children: name,
  isSmall = false,
  isCentered = false,
  isHidden = false,
  tab,
  menu,
}: Props) {
  const colors = useColors();
  const title = useRef<ComponentRef<typeof Text>>(null);
  usePageOnTop(title, tab ?? `${name} · Trvlin Again`);

  if (menu) {
    return (
      <View ref={title} role="heading" aria-level={1} tabIndex={-1} style={styles.title}>
        <Pressable
          {...paperMarks.words}
          role="button"
          aria-label={menu.accessibilityLabel}
          onPress={menu.onOpen}
          style={({ pressed }) => [styles.menu, pressed && styles.pressed]}
        >
          <Text style={[text.largeTitle, styles.large, styles.name, { color: colors.text }]}>
            {name}
          </Text>
          <MenuIcon color={colors.accent} />
        </Pressable>
      </View>
    );
  }

  return (
    <Text
      ref={title}
      role="heading"
      aria-level={1}
      tabIndex={-1}
      style={[
        isSmall ? text.title : [text.largeTitle, styles.large],
        styles.title,
        { color: colors.text },
        isCentered && styles.centered,
        isHidden && styles.hidden,
      ]}
    >
      {name}
    </Text>
  );
}

/** The size of a page's title, up to this much of the screen's width. */
function atMost(percent: number): TextStyle {
  if (Platform.OS !== 'web') return {};
  const { fontSize, lineHeight } = text.largeTitle;
  return {
    fontSize: `min(${fontSize}, ${percent}vw)`,
    lineHeight: `min(${lineHeight}, ${percent * 1.206}vw)`,
  } as object;
}

const styles = StyleSheet.create({
  // Only the website knows this style. It's chosen by the app, so it needs no ring.
  title: { outlineStyle: 'none' } as unknown as TextStyle,
  // On the website, the size stops growing where a long word would break in two.
  large: atMost(22),
  centered: {
    textAlign: 'center',
    ...atMost(17),
    // Lines get about as many words.
    ...(Platform.OS === 'web' && ({ textWrap: 'balance' } as object)),
  },
  menu: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.s,
    maxWidth: '100%',
    minHeight: MIN_TOUCH,
  },
  name: { flexShrink: 1 },
  pressed: { opacity: 0.6 },
  hidden: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
});
