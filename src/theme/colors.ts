import { useColorScheme } from 'react-native';

import { darkGlobeColors, lightGlobeColors } from './globeColors';
import type { GlobeColors } from './globeColors';
import { darkMapColors, lightMapColors } from './mapColors';
import type { MapColors } from './mapColors';
import { darkPaperColors, lightPaperColors } from './paperColors';
import type { PaperColors } from './paperColors';
import { darkPixelMapColors, lightPixelMapColors } from './pixelMapColors';
import type { PixelMapColors } from './pixelMapColors';

/** Colours are named by their job, not their look, so both modes can share them. */
export type Colors = {
  background: string;
  card: string;
  text: string;
  secondaryText: string;
  /** Decorative lines only. It's too faint for text. */
  line: string;
  /** Stamp red, the one accent. Use it sparingly. */
  accent: string;
  /** Text on top of the accent. */
  onAccent: string;
  /** One for each trip group. Always use them with the group's shape. */
  groups: { now: string; upcoming: string; possible: string; past: string };
  globe: GlobeColors;
  /** What the map is drawn with. */
  map: MapColors;
  /** The treasure map behind the plan. */
  paper: PaperColors;
  /** What the small map in the corner is painted with. */
  pixelMap: PixelMapColors;
};

/** Ink on parchment. The two backgrounds are repeated in `public/index.html`. */
export const lightColors: Colors = {
  background: '#F4EBD9',
  card: '#FFFBF2',
  text: '#2A2622',
  secondaryText: '#5E5345',
  line: '#CDBFA5',
  accent: '#A9241C',
  onAccent: '#FFFBF2',
  groups: { now: '#A9241C', upcoming: '#1F6266', possible: '#8A5A00', past: '#2A2622' },
  globe: lightGlobeColors,
  map: lightMapColors,
  paper: lightPaperColors,
  pixelMap: lightPixelMapColors,
};

/** The same map by lantern light: warm darks, never pure black. */
export const darkColors: Colors = {
  background: '#1A1714',
  card: '#2A2520',
  text: '#F3EAD9',
  secondaryText: '#BCAE9A',
  line: '#5C5145',
  accent: '#F58B80',
  onAccent: '#2A1512',
  groups: { now: '#F58B80', upcoming: '#7CC4C0', possible: '#E3B55B', past: '#F3EAD9' },
  globe: darkGlobeColors,
  map: darkMapColors,
  paper: darkPaperColors,
  pixelMap: darkPixelMapColors,
};

/** The colours for the phone's current light or dark setting. */
export function useColors(): Colors {
  return useColorScheme() === 'dark' ? darkColors : lightColors;
}
