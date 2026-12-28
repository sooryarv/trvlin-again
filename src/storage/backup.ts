import type { DateText, TripData } from '@/trips';

/**
 * The phone app will share and open files here, which needs a library we
 * haven't added yet. The website uses `backup.web.ts`.
 */
export const canBackUp = false;
export async function saveBackup(_data: TripData, _on: DateText): Promise<void> {}
export async function chooseBackup(): Promise<TripData | null> {
  return null;
}
