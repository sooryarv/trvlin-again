/** Why a search failed. "refused" means the server answered, but only with an error. */
export type Problem = 'unreachable' | 'slow' | 'refused' | 'unreadable';

export class SearchError extends Error {
  constructor(
    readonly problem: Problem,
    /** The number the server gave with its error, like 429 for "too many requests". */
    readonly code?: number,
  ) {
    super(`Search failed: ${problem} ${code ?? ''}`);
  }
}

/** A place that search found. */
export type FoundPlace = {
  id: string;
  name: string;
  /** What it is and where, to tell places with the same name apart: "Museum · Lisbon, Portugal". */
  detail: string;
  /** Two capital letters, like "PT". */
  countryCode: string | null;
  latitude: number;
  longitude: number;
};
