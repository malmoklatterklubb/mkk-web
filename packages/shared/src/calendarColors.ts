export const calendarColorKeys = [
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "indigo",
  "violet",
] as const;

export type CalendarColorKey = (typeof calendarColorKeys)[number];

export function isCalendarColorKey(value: unknown): value is CalendarColorKey {
  return typeof value === "string" && calendarColorKeys.some((key) => key === value);
}
