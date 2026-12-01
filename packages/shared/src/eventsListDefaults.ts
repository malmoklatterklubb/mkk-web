export const eventsListTextKeys = ["description", "empty", "title"] as const;

export type EventsListTextKey = (typeof eventsListTextKeys)[number];

export type EventsListTextLocale = "sv" | "en";

export type EventsListText = Record<EventsListTextKey, string>;

export const EVENTS_LIST_TEXT_DEFAULTS: Record<EventsListTextLocale, EventsListText> = {
  sv: {
    description: "Här hittar du våra kommande evenemang.",
    empty: "Inga kommande evenemang.",
    title: "Kommande evenemang",
  },
  en: {
    description: "Find our upcoming events.",
    empty: "No upcoming events.",
    title: "Upcoming events",
  },
};
