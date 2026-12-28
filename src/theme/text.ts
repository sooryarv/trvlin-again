import { Platform } from 'react-native';
import type { TextStyle } from 'react-native';

import { textSize } from './textSize';

/**
 * The phone's own serif (New York on Apple devices), for a hint of an old
 * travel journal. Nothing is downloaded. Everything else uses the system font.
 */
const serif = Platform.select({
  web: 'ui-serif, Georgia, serif',
  ios: 'ui-serif',
  default: 'serif',
});

function style(size: number, lineHeight: number, more?: TextStyle): TextStyle {
  return { fontSize: textSize(size), lineHeight: textSize(lineHeight), ...more };
}

/** Apple's text styles, with their names and sizes. */
export const text = {
  largeTitle: style(34, 41, { fontFamily: serif, fontWeight: '700' }),
  title: style(22, 28, { fontFamily: serif, fontWeight: '700' }),
  headline: style(17, 22, { fontWeight: '600' }),
  body: style(17, 22),
  footnote: style(13, 18),
};
