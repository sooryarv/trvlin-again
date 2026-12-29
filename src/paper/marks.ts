/** Something the website can find on the page. The phone app ignores it. */
const mark = (paper: 'start' | 'card' | 'words') => ({ dataSet: { paper } });

/** Put these on a view, so the trail knows what it is. It finds plain text by itself. */
export const paperMarks = {
  /** The trail sets off from behind this. */
  start: mark('start'),
  /** You can't see through this, so the trail goes under it. */
  card: mark('card'),
  /** The trail keeps clear of all of this, and not only its words. */
  words: mark('words'),
};
