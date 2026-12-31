import type { DateText } from '@/trips';

export type MonthFieldProps = {
  /** `YYYY-MM`, or only `YYYY`. */
  value: string | null;
  onChange: (value: string | null) => void;
  today: DateText;
};
