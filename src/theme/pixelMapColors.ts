/** What the small pixel map is painted with, in the same few tones as the globe. */
export type PixelMapColors = {
  land: string;
  /** Scattered dots, so land isn't one flat colour. */
  landSpeck: string;
  park: string;
  parkShade: string;
  sea: string;
  /** Away from the shore. */
  deepSea: string;
  /** Shallow water beside a coast. */
  foam: string;
  coast: string;
  road: string;
};

export const lightPixelMapColors: PixelMapColors = {
  land: '#EBCF94',
  landSpeck: '#DDB978',
  park: '#A9B665',
  parkShade: '#8FA052',
  sea: '#6FB0AE',
  deepSea: '#5A9C9F',
  foam: '#CDE6D2',
  coast: '#4B3626',
  road: '#FFF1C9',
};

export const darkPixelMapColors: PixelMapColors = {
  land: '#5C482F',
  landSpeck: '#4D3B26',
  park: '#4A5A32',
  parkShade: '#3D4C29',
  sea: '#1E4650',
  deepSea: '#173842',
  foam: '#3E7C80',
  coast: '#17110C',
  road: '#C9A56A',
};
