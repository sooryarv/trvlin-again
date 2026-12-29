/**
 * Starts `serviceWorker.js`, which keeps a copy of the app for when there's no connection.
 * It waits until the page has loaded, so the first visit isn't slower. Without it, or in a
 * browser that doesn't allow it, the app works as before but needs a connection to open.
 */
export function keepAppOnPhone() {
  // While developing there's no copy to keep, and an old one would only be confusing.
  if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
  const start = () => void navigator.serviceWorker.register('/sw.js').catch(() => {});
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}
