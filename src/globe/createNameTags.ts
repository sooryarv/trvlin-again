import { arrangeNames } from './arrangeNames';
import type { Sides } from './arrangeNames';

type Place = { latitude: number; longitude: number };
type Spot = { x: number; y: number };
/** Where a place is on the screen, in points, and whether it's on our side of the globe. */
export type OnScreen = (place: Place) => Spot & { isNear: boolean };

/** A country to name. The larger it is, the sooner it gets its name. */
export type ToName = Place & { name: string; size: number };

type Tag = Place & { right: number; down: number; tag: HTMLElement };

/** The names of countries, as ordinary words over the globe, so they're sharp at any size. */
export function createNameTags(frame: HTMLElement) {
  let tags: Tag[] = [];

  /** Moves every name along with its country. */
  function follow(onScreen: OnScreen) {
    for (const { tag, right, down, ...place } of tags) {
      const { x, y, isNear } = onScreen(place);
      tag.style.transform = `translate(${x + right}px, ${y + down}px)`;
      tag.style.visibility = isNear ? '' : 'hidden';
    }
  }

  function clear() {
    frame.replaceChildren();
    tags = [];
  }

  return {
    follow,
    clear,
    /** Names as many as there's room for, clear of the pins and the buttons. */
    show(countries: ToName[], onScreen: OnScreen, pins: Spot[], buttons: Sides[], room: Sides) {
      clear();
      const tagged = countries
        .map((country) => ({ ...country, ...onScreen(country) }))
        .filter(({ isNear }) => isNear)
        .sort((a, b) => b.size - a.size)
        .map((country) => {
          const tag = document.createElement('span');
          tag.textContent = country.name;
          frame.append(tag);
          return { ...country, tag };
        })
        // All of them are on the page first, so the browser measures them in one go.
        .map((country) => ({
          ...country,
          width: country.tag.offsetWidth,
          height: country.tag.offsetHeight,
        }));
      tags = arrangeNames(tagged, pins, buttons, room).map(({ item, right, down }) => {
        const { latitude, longitude, tag } = item;
        return { latitude, longitude, tag, right, down };
      });
      frame.replaceChildren(...tags.map(({ tag }) => tag));
      follow(onScreen);
    },
  };
}
