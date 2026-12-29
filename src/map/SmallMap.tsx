import { View } from 'react-native';

import { useColors } from '@/theme';

import { SMALL_MAP } from './smallMapSize';
import type { SmallMapProps } from './types';

/** The phone app's small map will go here. The website uses `SmallMap.web.tsx`. */
export function SmallMap(_props: SmallMapProps) {
  const colors = useColors();
  return <View style={{ ...SMALL_MAP, backgroundColor: colors.pixelMap.land }} />;
}
