// Dates in the admin area are London time, wherever the browser or server is.

const ZONE = "Europe/London";

export const formatDateTime = (date: Date | string) =>
  new Date(date).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: ZONE,
  });

/** An instant as the value of a datetime-local field: "2027-06-01T09:30". */
export const toLondonInput = (date: Date | string) =>
  new Date(date)
    .toLocaleString("sv-SE", { timeZone: ZONE })
    .slice(0, 16)
    .replace(" ", "T");

/** The reverse, or null if it is not a date. */
export function fromLondonInput(value: string): Date | null {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value)) return null;
  const asUtc = Date.parse(`${value}:00Z`);
  if (Number.isNaN(asUtc)) return null;
  // London is at UTC or one hour ahead of it.
  for (const hours of [1, 0]) {
    const date = new Date(asUtc - hours * 3_600_000);
    if (toLondonInput(date) === value) return date;
  }
  return new Date(asUtc); // the hour skipped when the clocks go forward
}
