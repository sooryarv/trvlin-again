/** A place that search found. */
export type FoundPlace = {
  id: string;
  name: string;
  /** What it is and where, to tell places with the same name apart: "Museum · Lisbon, Portugal". */
  detail: string;
  latitude: number;
  longitude: number;
};
