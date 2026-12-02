import {
  EVENTS_LIST_TEXT_DEFAULTS,
  TICKET_AVAILABILITY_LABEL_DEFAULTS,
  TODAY_BLOCK_LABEL_DEFAULTS,
  eventsListTextKeys,
  todayBlockLabelKeys,
  type EventsListText,
  type TodayBlockLabels,
} from "@mkk-web/shared";
import type { ContentLocale } from "./routes";

export type TicketAvailability = number | "many" | "saleEnded" | "soldOut";

const STOCKHOLM_TIME_ZONE = "Europe/Stockholm";

function stockholmDateParts(value: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: STOCKHOLM_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((item) => item.type === type)?.value);

  return { year: part("year"), month: part("month"), day: part("day") };
}

function stockholmOffset(value: Date) {
  const timeZoneName = new Intl.DateTimeFormat("en-US", {
    timeZone: STOCKHOLM_TIME_ZONE,
    timeZoneName: "longOffset",
  })
    .formatToParts(value)
    .find((item) => item.type === "timeZoneName")?.value;
  const match = timeZoneName?.match(/^GMT([+-])(\d{2}):(\d{2})$/);
  if (!match) throw new Error("Could not determine the Stockholm time-zone offset.");

  const offset = Number(match[2]) * 60 + Number(match[3]);
  return match[1] === "+" ? offset : -offset;
}

function stockholmMidnight({ year, month, day }: ReturnType<typeof stockholmDateParts>) {
  const utcMidnight = new Date(Date.UTC(year, month - 1, day));
  return new Date(utcMidnight.valueOf() - stockholmOffset(utcMidnight) * 60_000);
}

export function formatDate(value: string, locale: ContentLocale) {
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return value;

  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "sv-SE", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatCalendarTime(value: string, locale: ContentLocale) {
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return value;

  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "sv-SE", {
    timeZone: STOCKHOLM_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatCalendarDay(value: string, locale: ContentLocale) {
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00Z` : value);
  if (Number.isNaN(date.valueOf())) return { weekday: value, date: value };

  const formatter = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "sv-SE", {
    timeZone: "Europe/Stockholm",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const parts = formatter.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";

  return {
    weekday: part("weekday"),
    date: `${part("day")} ${part("month")} ${part("year")}`,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function resolveTodayBlockLabels(value: unknown, locale: ContentLocale): TodayBlockLabels {
  const labels = isRecord(value) ? value : {};

  return Object.fromEntries(
    todayBlockLabelKeys.map((key) => {
      const label = labels[key];
      return [
        key,
        typeof label === "string" && label.trim() ? label : TODAY_BLOCK_LABEL_DEFAULTS[locale][key],
      ];
    }),
  ) as TodayBlockLabels;
}

export function resolveEventsListText(value: unknown, locale: ContentLocale): EventsListText {
  const text = isRecord(value) ? value : {};

  return Object.fromEntries(
    eventsListTextKeys.map((key) => {
      const item = text[key];
      return [
        key,
        typeof item === "string" && item.trim() ? item : EVENTS_LIST_TEXT_DEFAULTS[locale][key],
      ];
    }),
  ) as EventsListText;
}

export function formatTicketAvailability(value: TicketAvailability, locale: ContentLocale) {
  const labels = TICKET_AVAILABILITY_LABEL_DEFAULTS[locale];

  if (typeof value === "number") {
    return `${value} ${value === 1 ? labels.placeLeft : labels.placesLeft}`;
  }

  return labels[value];
}

export function stockholmDayRange(value = new Date()) {
  const today = stockholmDateParts(value);
  const tomorrow = stockholmDateParts(
    new Date(Date.UTC(today.year, today.month - 1, today.day + 1)),
  );

  return {
    timeMin: stockholmMidnight(today).toISOString(),
    timeMax: stockholmMidnight(tomorrow).toISOString(),
  };
}
