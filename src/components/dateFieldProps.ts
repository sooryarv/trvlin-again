import type { DateText } from '@/trips';

export type DateFieldProps = {
  label: string;
  value: DateText | null;
  onChange: (value: DateText | null) => void;
};
