export const todayBlockLabelKeys = ["allDay", "empty", "failed", "heading", "loading"] as const;

export type TodayBlockLabelKey = (typeof todayBlockLabelKeys)[number];

export type TodayBlockLabelLocale = "sv" | "en";

export type TodayBlockLabels = Record<TodayBlockLabelKey, string>;

export const TODAY_BLOCK_LABEL_DEFAULTS: Record<TodayBlockLabelLocale, TodayBlockLabels> = {
  sv: {
    allDay: "Hela dagen",
    empty: "Idag är hallen obemannad.",
    failed: "Dagens aktiviteter kunde inte laddas.",
    heading: "Dagens aktiviteter",
    loading: "Laddar dagens aktiviteter…",
  },
  en: {
    allDay: "All day",
    empty: "The gym is unstaffed today.",
    failed: "Today's events could not be loaded.",
    heading: "Today's events",
    loading: "Loading today's events…",
  },
};
