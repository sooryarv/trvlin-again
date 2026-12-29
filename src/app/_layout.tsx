import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

import { StorageGate } from '@/components/StorageGate';
import { Toast } from '@/components/Toast';
import { useColors } from '@/theme';

/** Wraps every screen: light or dark colours, and moving between screens. */
export default function RootLayout() {
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;
  const { background, card, text, line, accent } = useColors();
  const colors = {
    background,
    card,
    text,
    border: line,
    primary: accent,
    notification: accent,
  };

  return (
    <ThemeProvider value={{ ...base, colors }}>
      <StorageGate>
        <Stack screenOptions={{ headerShown: false, title: 'Trvlin Again' }} />
        <Toast />
      </StorageGate>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
