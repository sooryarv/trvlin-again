import { readTripData, writeTripData } from '@/trips';
import type { DateText, TripData } from '@/trips';

export const canBackUp = true;

/** Hands over every trip as one file. On a phone that's the share sheet, with "Save to Files". */
export async function saveBackup(data: TripData, on: DateText): Promise<void> {
  const name = `trvlin-again-${on}.json`;
  const file = new File([writeTripData(data)], name, { type: 'application/json' });
  const isPhone = matchMedia('(pointer: coarse)').matches;

  if (isPhone && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] });
    } catch (error) {
      // Closing the share sheet isn't a problem to fix.
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }

  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  // Give the browser time to finish saving before letting go of the file.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

/** Asks for a backup file and reads it. Null means none was picked. It throws if the file is no good. */
export function chooseBackup(): Promise<TripData | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.addEventListener('cancel', () => resolve(null));
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      file.text().then(readTripData).then(resolve, reject);
    });
    input.click();
  });
}
