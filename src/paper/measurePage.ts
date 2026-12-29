import type { Box, Page } from './trail';

/**
 * Finds out where everything is on a page, for the trail. Things that stick to the screen
 * let go for a moment, so they're measured where they belong. That's never visible.
 */
export function measurePage(page: HTMLElement): Page {
  const marked = [...page.querySelectorAll<HTMLElement>('[data-paper]')];
  const letGo = marked
    .filter((element) => getComputedStyle(element).position === 'sticky')
    // Some have this in their own style and some don't, so each gets back exactly what it had.
    .map((element) => ({ element, position: element.style.position }));
  letGo.forEach(({ element }) => (element.style.position = 'static'));

  const { left, top, width, height } = page.getBoundingClientRect();
  const toBox = (rect: DOMRect): Box => ({
    left: rect.left - left,
    top: rect.top - top,
    right: rect.right - left,
    bottom: rect.bottom - top,
  });
  const boxesOf = (kind: string) =>
    marked
      .filter(({ dataset }) => dataset.paper === kind)
      .map((element) => toBox(element.getBoundingClientRect()));

  const words = boxesOf('words');
  const texts = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (texts.nextNode()) {
    const { currentNode } = texts;
    if (!currentNode.nodeValue?.trim() || currentNode.parentElement?.closest('[data-paper]')) {
      continue;
    }
    range.selectNodeContents(currentNode);
    // One box for each line.
    words.push(...[...range.getClientRects()].map(toBox));
  }

  const measured = {
    width,
    height,
    start: boxesOf('start').at(0) ?? null,
    cards: boxesOf('card'),
    words,
  };
  letGo.forEach(({ element, position }) => (element.style.position = position));
  return measured;
}
