export const DAY_MS = 86_400_000;

/** Day number in local time, so the day changes at the student's own midnight. */
export function dayOf(ms: number): number {
  return Math.floor((ms - new Date(ms).getTimezoneOffset() * 60_000) / DAY_MS);
}

/** The date (noon UTC) of a day number. Used to write its name. */
export function dateOfDay(day: number): Date {
  return new Date(day * DAY_MS + DAY_MS / 2);
}

export function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
