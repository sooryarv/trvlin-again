/** What the treasure map behind the plan is drawn with. */
export type PaperColors = {
  /** From bare paper to the darkest stain that text can sit on. The first is the page's background. */
  tones: [bare: string, light: string, stained: string];
  /** Darker still, and only along the edges, where there's never any text. */
  scorched: string;
  burnt: string;
  coast: string;
  /** The trail and its X's keep clear of words, so they can be bolder. */
  trail: string;
  cross: string;
  compass: { line: string; dark: string; pale: string };
};

export const lightPaperColors: PaperColors = {
  tones: ['#F4EBD9', '#EEE1C6', '#E5D2AC'],
  scorched: '#D2B37F',
  burnt: '#A67C4B',
  coast: '#E2CFA6',
  trail: '#C39C62',
  cross: '#B07F47',
  compass: { line: '#D3B98D', dark: '#C6A878', pale: '#F8F0DF' },
};

export const darkPaperColors: PaperColors = {
  tones: ['#1A1714', '#241E18', '#30261B'],
  scorched: '#3E2F1E',
  burnt: '#0C0907',
  coast: '#352A1D',
  trail: '#6B5231',
  cross: '#80623A',
  compass: { line: '#574630', dark: '#5E4A30', pale: '#1F1A15' },
};
