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
        isSmall ? text.title : text.largeTitle,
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

const styles = StyleSheet.create({
  // Only the website knows this style. It's chosen by the app, so it needs no ring.
  title: { outlineStyle: 'none' } as unknown as TextStyle,
  centered: {
    textAlign: 'center',
    // On the website, lines get about as many words. The size stops growing where a long
    // word would break in two.
    ...(Platform.OS === 'web' &&
      ({
        textWrap: 'balance',
        fontSize: `min(${text.largeTitle.fontSize}, 17vw)`,
        lineHeight: `min(${text.largeTitle.lineHeight}, 20.5vw)`,
      } as object)),
  },
  hidden: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
});
