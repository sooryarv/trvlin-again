/** The map's own colours, named by what they draw. */
export type MapColors = {
  land: string;
  park: string;
  sand: string;
  ice: string;
  building: string;
  water: string;
  /** Ink for coastlines, railways and borders. */
  coast: string;
  street: string;
  mainRoad: string;
  motorway: string;
  /** The thin line down both sides of a road. */
  roadEdge: string;
  label: string;
  waterLabel: string;
};

/** Sepia ink on parchment, a shade darker than the app's own background. */
export const lightMapColors: MapColors = {
  land: '#EADCBF',
  park: '#D5CFA2',
  sand: '#F2E2B4',
  ice: '#F7F3EA',
  building: '#DCCAA5',
  water: '#BFCBC0',
  coast: '#6B5A45',
  street: '#F8F0DE',
  mainRoad: '#F0D9A4',
  motorway: '#E2BE80',
  roadEdge: '#B79F77',
  label: '#2F2921',
  waterLabel: '#2C4745',
};

/** The same map by lantern light. */
export const darkMapColors: MapColors = {
  land: '#332C25',
  park: '#38392A',
  sand: '#40372A',
  ice: '#4A4742',
  building: '#40372D',
  water: '#1B282C',
  coast: '#A8977F',
  street: '#5A4E41',
  mainRoad: '#69583F',
  motorway: '#765F41',
  roadEdge: '#231E19',
  label: '#F3EAD9',
  waterLabel: '#A9C4C1',
};
