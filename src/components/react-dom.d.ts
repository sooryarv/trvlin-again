/** The one thing we use from React's website half, which comes without types. */
declare module 'react-dom' {
  /** Draws what `change` sets right away, instead of a moment later. */
  export function flushSync(change: () => void): void;
}
