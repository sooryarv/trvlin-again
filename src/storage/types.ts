/**
 * Where saved trips live. It only handles text, so swapping the device for a
 * database means writing one new version of this and nothing else.
 */
export type TextStorage = {
  /** Null means nothing has been saved yet. */
  read(): Promise<string | null>;
  write(text: string): Promise<void>;
  /** Tells us when something else, like another tab, may have changed it. */
  onOutsideChange?(listener: () => void): void;
};
