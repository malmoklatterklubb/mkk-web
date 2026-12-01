import type { CalendarColorKey } from "@mkk-web/shared";
import type { LiveDataEntry } from "astro";
import type { LiveLoader } from "astro/loaders";
import type { Locale } from "./localization";

const FIENTA_EVENTS_URL = "https://fienta.com/api/v1/events";
const FIENTA_URL = "https://fienta.com";

export type FientaEventCategory = {
  id: string;
  title: string;
  searchStrings: string[];
  color: CalendarColorKey;
};

export type FientaEvent = {
  title: string;
  startsAt: string;
  eventStatus: "scheduled";
  public: true;
  published: true;
  url: string;
  ticketsAvailable?: FientaTicketAvailability;
  categories: Array<Pick<FientaEventCategory, "id" | "title" | "color">>;
};

export type FientaTicketAvailability = number | "many" | "saleEnded" | "soldOut";

export type FientaEventEntryFilter = FientaEventsFilter & { id: string };

export type FientaEventsFilter = {
  categories: FientaEventCategory[];
  locale?: Locale;
  timeMin?: string;
};

type FientaEventsLoaderOptions = {
  apiKey: string;
  fetch?: typeof globalThis.fetch;
  now?: () => Date;
};

type ParsedEvent = {
  id: string;
  data: FientaEvent;
  updatedAt?: Date;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalized(value: string) {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

function localizedTitle(value: Record<string, unknown>, locale: Locale) {
  const translations = value.translations;
  if (!isRecord(translations)) return undefined;

  const translation = [translations[locale], translations.sv, ...Object.values(translations)].find(
    isTitle,
  );

  return isRecord(translation) && typeof translation.title === "string"
    ? translation.title.trim()
    : undefined;
}

function isTitle(value: unknown): value is Record<string, unknown> & { title: string } {
  return isRecord(value) && typeof value.title === "string" && value.title.trim().length > 0;
}

function translationTitles(value: Record<string, unknown>) {
  return isRecord(value.translations)
    ? Object.values(value.translations).flatMap((translation) =>
        isTitle(translation) ? [normalized(translation.title)] : [],
      )
    : [];
}

function date(value: unknown) {
  if (typeof value !== "string") return undefined;

  const parsed = new Date(value);
  return Number.isNaN(parsed.valueOf()) ? undefined : parsed;
}

function eventsFromResponse(value: unknown) {
  return isRecord(value) && Array.isArray(value.data) ? value.data.filter(isRecord) : [];
}

function parseEvent(
  value: Record<string, unknown>,
  categories: FientaEventCategory[],
  locale: Locale,
  minimumStart: Date,
): ParsedEvent | undefined {
  const id =
    typeof value.id === "number" || typeof value.id === "string" ? String(value.id) : undefined;
  const title = localizedTitle(value, locale);
  const startsAt = typeof value.starts_at_utc === "string" ? value.starts_at_utc : undefined;
  const start = date(startsAt);
  const url = typeof value.url === "string" ? value.url : undefined;

  if (
    !id ||
    !title ||
    !startsAt ||
    !start ||
    start < minimumStart ||
    !url ||
    value.event_status !== "scheduled" ||
    value.is_public !== true ||
    value.is_published !== true
  ) {
    return undefined;
  }

  const titles = translationTitles(value);
  const matches = categories.filter((category) => {
    return category.searchStrings.some((value) => {
      const searchString = normalized(value);
      return (
        searchString.length > 0 && titles.some((eventTitle) => eventTitle.includes(searchString))
      );
    });
  });
  if (matches.length === 0) return undefined;

  return {
    id,
    data: {
      title,
      startsAt,
      eventStatus: "scheduled",
      public: true,
      published: true,
      url,
      categories: matches.map(({ id, title, color }) => ({ id, title, color })),
    },
    updatedAt: date(value.updated_at),
  };
}

function cacheHint(events: ParsedEvent[], categories: FientaEventCategory[]) {
  const lastModified = events.reduce<Date | undefined>((latest, event) => {
    if (!event.updatedAt) return latest;
    return !latest || event.updatedAt > latest ? event.updatedAt : latest;
  }, undefined);

  return {
    tags: ["fienta", "fienta-events", ...categories.map(({ id }) => `event-category:${id}`)],
    ...(lastModified ? { lastModified } : {}),
  };
}

function entry(event: ParsedEvent, categories: FientaEventCategory[]): LiveDataEntry<FientaEvent> {
  return {
    id: event.id,
    data: event.data,
    cacheHint: {
      ...cacheHint([event], categories),
      tags: ["fienta", "fienta-events", `fienta-event:${event.id}`],
    },
  };
}

function requestStart(date: Date) {
  return date.toISOString().slice(0, 19).replace("T", " ");
}

function ticketAvailabilityUrl(eventUrl: string) {
  try {
    const slug = new URL(eventUrl).pathname.split("/").filter(Boolean).at(-1);
    return slug
      ? new URL(`/api/v1/${encodeURIComponent(slug)}/tickets-available`, FIENTA_URL)
      : undefined;
  } catch {
    return undefined;
  }
}

export function fientaEventsLoader({
  apiKey,
  fetch: fetchImplementation = globalThis.fetch,
  now = () => new Date(),
}: FientaEventsLoaderOptions): LiveLoader<FientaEvent, FientaEventEntryFilter, FientaEventsFilter> {
  async function loadTicketAvailability(eventUrl: string) {
    const url = ticketAvailabilityUrl(eventUrl);
    if (!url) return undefined;

    try {
      const response = await fetchImplementation(url);
      if (!response.ok) return undefined;

      const value: unknown = await response.json();
      if (value === true) return "many";
      if (value === false) return "saleEnded";
      if (value === 0) return "soldOut";
      return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : undefined;
    } catch {
      return undefined;
    }
  }

  async function loadEvents(filter: FientaEventsFilter) {
    const categories = filter.categories ?? [];
    if (categories.length === 0) return [];

    const minimumStart = filter.timeMin ? date(filter.timeMin) : now();
    if (!minimumStart) throw new Error("Fienta timeMin must be a valid ISO timestamp.");

    const locale = filter.locale ?? "sv";
    const url = new URL(FIENTA_EVENTS_URL);
    url.searchParams.set("locale", locale);
    url.searchParams.set("starts_from", requestStart(minimumStart));

    const response = await fetchImplementation(url, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!response.ok) {
      throw new Error(`Fienta events returned ${response.status} ${response.statusText}.`);
    }

    const events = eventsFromResponse(await response.json())
      .flatMap((event) => {
        const parsed = parseEvent(event, categories, locale, minimumStart);
        return parsed ? [parsed] : [];
      })
      .sort((first, second) => first.data.startsAt.localeCompare(second.data.startsAt));

    return Promise.all(
      events.map(async (event) => {
        const ticketsAvailable = await loadTicketAvailability(event.data.url);
        return ticketsAvailable === undefined
          ? event
          : { ...event, data: { ...event.data, ticketsAvailable } };
      }),
    );
  }

  return {
    name: "fienta-events",
    async loadEntry({ filter }) {
      try {
        const event = (await loadEvents(filter)).find((item) => item.id === filter.id);
        return event ? entry(event, filter.categories) : undefined;
      } catch (cause) {
        return { error: new Error("Could not load the Fienta event.", { cause }) };
      }
    },
    async loadCollection({ filter }) {
      try {
        const activeFilter = filter ?? { categories: [] };
        const events = await loadEvents(activeFilter);
        return {
          entries: events.map((event) => entry(event, activeFilter.categories)),
          cacheHint: cacheHint(events, activeFilter.categories),
        };
      } catch (cause) {
        return { error: new Error("Could not load Fienta events.", { cause }) };
      }
    },
  };
}
