import './pickBox.css';

import type { CSSProperties, ReactNode } from 'react';

import { paperMarks } from '@/paper';
import { text, useColors } from '@/theme';

type Props = {
  label: string;
  /** What's chosen, or what to do when nothing is. */
  words: string;
  isEmpty: boolean;
  /** Only a line under it, for on a ticket. */
  isLine?: boolean;
  /** The browser's own field. It's made with the text size, or an iPhone zooms in on it. */
  children: (style: CSSProperties) => ReactNode;
};

/** A box with a label and a choice, which opens the browser's own picker. For the website only. */
export function PickBox({ label, words, isEmpty, isLine, children }: Props) {
  const colors = useColors();
  const inks = {
    '--line': colors.line,
    '--soft': colors.secondaryText,
    '--card': colors.card,
    '--ink': colors.text,
    '--accent': colors.accent,
  };

  return (
    <span
      className="pick-box"
      data-empty={isEmpty || undefined}
      data-line={isLine || undefined}
      data-paper={paperMarks.card.dataSet.paper}
      style={inks as CSSProperties}
    >
      <span
        aria-hidden
        style={{ ...(text.footnote as CSSProperties), color: colors.secondaryText }}
      >
        {label}
      </span>
      <span
        aria-hidden
        style={{
          ...(text.headline as CSSProperties),
          color: isEmpty ? colors.accent : colors.text,
        }}
      >
        {words}
      </span>
      {children(text.body as CSSProperties)}
    </span>
  );
}
