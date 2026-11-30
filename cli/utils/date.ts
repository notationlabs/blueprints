const DAY_MS = 86_400_000;

/** Whether the text is a `YYYY-MM-DD` date that exists in the calendar. */
export function isCalendarDate(text: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number) as [
    number,
    number,
    number,
  ];
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** The whole days from the start of a `YYYY-MM-DD` date, in UTC, to now. */
export function daysSince(date: string) {
  return Math.floor((Date.now() - Date.parse(`${date}T00:00:00Z`)) / DAY_MS);
}

/** Today's date in UTC, as `YYYY-MM-DD`. */
export function today() {
  return new Date().toISOString().slice(0, 10);
}
