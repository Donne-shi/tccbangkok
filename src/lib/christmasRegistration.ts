export type ChristmasAttendanceCountError = 'adult-count' | 'child-count' | null;

export function validateChristmasAttendanceCounts(adults: string, children: string): ChristmasAttendanceCountError {
  const adultCount = Number(adults);
  const childCount = Number(children);

  if (!Number.isInteger(adultCount) || adultCount < 1) return 'adult-count';
  if (!Number.isInteger(childCount) || childCount < 0) return 'child-count';
  return null;
}