import { Platform } from 'react-native';

import { textSize } from './textSize';

// Every test runs twice: once as the website and once as an iPhone app.
if (Platform.OS === 'web') {
  test('on the web, sizes are relative so they follow the reader’s text size', () => {
    expect(textSize(17)).toBe('1rem');
    expect(textSize(34)).toBe('2rem');
  });
} else {
  test('in the phone app, sizes stay in points because the phone scales them', () => {
    expect(textSize(17)).toBe(17);
    expect(textSize(34)).toBe(34);
  });
}
