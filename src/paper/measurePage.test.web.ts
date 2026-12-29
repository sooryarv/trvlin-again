// Ends in `.web.ts` because only the website has a page to measure.
import { measurePage } from './measurePage';

test('things that stick to the screen still do after measuring', () => {
  const page = document.createElement('div');
  document.head.innerHTML = '<style>.bar { position: sticky }</style>';
  page.innerHTML =
    '<div class="bar" data-paper="card"></div>' +
    '<div style="position: sticky; bottom: 16px" data-paper="words"></div>';
  document.body.append(page);
  const [bar, corner] = page.querySelectorAll<HTMLElement>('[data-paper]');

  const { cards, words } = measurePage(page);
  expect([cards.length, words.length]).toEqual([1, 1]);
  expect(bar.style.position).toBe('');
  expect(corner.style.position).toBe('sticky');
});
