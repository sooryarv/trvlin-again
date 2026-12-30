import { useRef } from 'react';
import type { ComponentRef } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import type { TextStyle } from 'react-native';

import { text, useColors } from '@/theme';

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
}: Props) {
  const colors = useColors();
  const title = useRef<ComponentRef<typeof Text>>(null);
  usePageOnTop(title, tab ?? `${name} · Trvlin Again`);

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
  hidden: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
});
