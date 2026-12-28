import { useTheme } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { textSize } from '@/theme/textSize';

export default function HomeScreen() {
  const { colors } = useTheme();

  return (
    <SafeAreaView style={styles.screen}>
      <Text role="heading" aria-level={1} style={[styles.title, { color: colors.text }]}>
        Trvlin Again
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: textSize(34), fontWeight: '700', textAlign: 'center' },
});
