import type { DateText } from '@/trips';

export type DateFieldProps = {
  label: string;
  value: DateText | null;
  /** The first date that makes sense. */
  min?: DateText | null;
  /** A ticket is narrow, so there it leaves out the weekday. */
  isOnTicket?: boolean;
  onChange: (value: DateText | null) => void;
  /** Called instead of `onChange` for a date before `min`. */
  onTooEarly?: () => void;
};
