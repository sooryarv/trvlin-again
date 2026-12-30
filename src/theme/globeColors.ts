/** Three tones for each, from lit to shaded, blended with a dot pattern. */
type Tones = [lit: string, middle: string, shaded: string];

/** What the pixel globe is painted with. Its pins use the trip group colours. */
export type GlobeColors = {
  sea: Tones;
  land: Tones;
  /** Shallow water beside a coast. */
  foam: string;
  /** The south side of land, so it looks raised. */
  cliff: string;
  /** The outline of the globe itself. */
  rim: string;
  /** Countries you've been to, the line around them, and the one between two of them. */
  visited: Tones;
  visitedEdge: string;
  visitedLine: string;
  /** The dots on a country you'd go back to. */
  goBack: string;
  /** The dots and dashes on a country you'd like to see. */
  wishlist: string;
};

export const lightGlobeColors: GlobeColors = {
  sea: ['#8CC4BC', '#6FB0AE', '#5A9C9F'],
  land: ['#F6E1AE', '#EBCF94', '#DDB978'],
  foam: '#CDE6D2',
  cliff: '#7A5A3C',
  rim: '#4B3626',
  visited: ['#A9BD6B', '#93AB58', '#7D9648'],
  visitedEdge: '#667F38',
  visitedLine: '#839C4C',
  goBack: '#F6E1AE',
  wishlist: '#6B8638',
};

export const darkGlobeColors: GlobeColors = {
  sea: ['#2F6670', '#1E4650', '#142F38'],
  land: ['#8C6F48', '#6D5537', '#4F3D28'],
  foam: '#3E7C80',
  cliff: '#2A1D13',
  rim: '#E3CFA6',
  visited: ['#7F9850', '#64803F', '#4B642F'],
  visitedEdge: '#A5BF72',
  visitedLine: '#93AD63',
  goBack: '#E3CFA6',
  wishlist: '#9DB968',
};
