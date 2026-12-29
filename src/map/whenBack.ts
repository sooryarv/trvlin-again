/**
 * Calls back when it's worth trying the internet again: the connection returned, or
 * someone came back to the page. The answer stops it.
 */
export function whenBack(tryAgain: () => void): () => void {
  const looked = () => {
    if (document.visibilityState === 'visible') tryAgain();
  };
  window.addEventListener('online', tryAgain);
  document.addEventListener('visibilitychange', looked);
  return () => {
    window.removeEventListener('online', tryAgain);
    document.removeEventListener('visibilitychange', looked);
  };
}
