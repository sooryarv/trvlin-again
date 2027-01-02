import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, useColorScheme } from 'react-native';

import { ExampleFrame } from '@/components/ExampleFrame';
import { StorageGate } from '@/components/StorageGate';
import { Toast } from '@/components/Toast';
import { keepAppOnPhone } from '@/offline';
import { useColors } from '@/theme';

/** Wraps every screen: light or dark colours, and moving between screens. */
export default function RootLayout() {
  useEffect(keepAppOnPhone, []);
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
        <ExampleFrame>
          <Stack screenOptions={{ headerShown: false, title: 'Trvlin Again' }}>
            {/* On the website the page stays in view while the map opens out of its corner, and
                while the globe grows. The phone app can use Apple's own zoom for that. */}
            {['trip/[id]/map', 'globe'].map((name) => (
              <Stack.Screen
                key={name}
                name={name}
                options={{ presentation: Platform.OS === 'web' ? 'transparentModal' : 'card' }}
              />
            ))}
          </Stack>
          <Toast />
        </ExampleFrame>
      </StorageGate>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
