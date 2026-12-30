import { Platform } from 'react-native';

import { iconSize, textSize } from './textSize';

// Every test runs twice: once as the website and once as an iPhone app.
if (Platform.OS === 'web') {
  test('on the web, sizes are relative so they follow the reader’s text size', () => {
    expect(textSize(17)).toBe('1rem');
    expect(textSize(34)).toBe('2rem');
  });

  test('words in a bar stop growing, so the page keeps its room', () => {
    expect(textSize(17, 20)).toBe('min(1rem, 20px)');
  });

  test('icons grow with the words beside them, up to twice their size', () => {
    expect(iconSize(17)).toBe('min(1rem, 34px)');
  });
} else {
  test('in the phone app, sizes stay in points because the phone scales them', () => {
    expect(textSize(17)).toBe(17);
    expect(textSize(34)).toBe(34);
    expect(textSize(17, 20)).toBe(17);
    expect(iconSize(17)).toBe(17);
  });
}
