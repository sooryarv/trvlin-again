/**
 * MapLibre is about half of the app's code. Loading it this way, and only this way,
 * keeps it in a file of its own, so a trip's plan never waits for its map.
 */
export const loadMapCode = () => import('./mapCode');
