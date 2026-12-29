import { Platform } from 'react-native';

/** Apple's default body text size, in points. */
const BODY = 17;

/**
 * A text size, written in Apple's points, that grows with the reader's own
 * text size setting. Phone apps do this by themselves. The web needs `rem`,
 * which `public/index.html` ties to the iPhone's setting.
 */
export function textSize(points: number): number {
  if (Platform.OS !== 'web') return points;
  // React Native's types only allow numbers, but on the web it accepts CSS units.
  return `${points / BODY}rem` as unknown as number;
}

/** The same for an icon beside words. It stops at twice its size, to leave room for them. */
export function iconSize(points: number): number {
  if (Platform.OS !== 'web') return points;
  return `min(${points / BODY}rem, ${points * 2}px)` as unknown as number;
}
