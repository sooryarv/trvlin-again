/** The page that something is on: the part of the screen that scrolls. For the website only. */
export function pageOf(element: HTMLElement): HTMLElement | null {
  let page = element.parentElement;
  while (page && !/auto|scroll/.test(getComputedStyle(page).overflowY)) page = page.parentElement;
  return page;
}
