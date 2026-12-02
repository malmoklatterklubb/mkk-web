import type { ColorKey } from "@mkk-web/shared";
import type { LiveDataEntry } from "astro";
import type { LiveLoader } from "astro/loaders";
import ICAL from "ical.js";
import type { Locale } from "./localization";

type CalendarRange = {
  timeMin?: string;
  timeMax?: string;
};

export type CalendarEventEntryFilter = {
  feedId: string;
  eventId: string;
  locale?: Locale;
};

export type CalendarEventsFilter = CalendarRange & {
  feedIds?: string[];
  locale?: Locale;
};

export type CalendarFeed = {
  id: string;
  feedUrl: string;
  color?: ColorKey;
  displayTitle?: string;
  updatedAt?: Date;
};

type CalendarDate = {
  date?: string;
  dateTime?: string;
  timeZone?: string;
};

export type CalendarEvent = {
  calendarFeed: string;
  title: string;
  originalTitle?: string;
  color?: ColorKey;
  description?: string;
  location?: string;
  url?: string;
  start: CalendarDate;
  end: CalendarDate;
  allDay: boolean;
  updated?: string;
};

type CalendarEventsLoaderOptions = {
  getFeeds: (locale: Locale) => Promise<CalendarFeed[]>;
  fetch?: typeof globalThis.fetch;
};

type ParsedEvent = {
  id: string;
  data: CalendarEvent;
  updated?: Date;
};

type LoadedCalendarFeed = {
  feed: CalendarFeed;
  events: ParsedEvent[];
};

function defaultRange(): Required<CalendarRange> {
  const timeMin = new Date();
  const timeMax = new Date(timeMin);
  timeMax.setUTCFullYear(timeMax.getUTCFullYear() + 1);

  return { timeMin: timeMin.toISOString(), timeMax: timeMax.toISOString() };
}

function rangeDates(range: CalendarRange) {
  const { timeMin, timeMax } = { ...defaultRange(), ...range };
  const start = new Date(timeMin);
  const end = new Date(timeMax);

  if (Number.isNaN(start.valueOf()) || Number.isNaN(end.valueOf()) || start >= end) {
    throw new Error("Calendar timeMin and timeMax must be valid ascending ISO timestamps.");
  }

  return { start, end };
}

function propertyDate(component: InstanceType<typeof ICAL.Component>, name: string) {
  const value = component.getFirstPropertyValue(name);
  return value instanceof ICAL.Time ? value.toJSDate() : undefined;
}

function calendarDate(time: InstanceType<typeof ICAL.Time>, allDay = time.isDate): CalendarDate {
  if (allDay) {
    return {
      date: `${time.year.toString().padStart(4, "0")}-${time.month.toString().padStart(2, "0")}-${time.day.toString().padStart(2, "0")}`,
    };
  }

  return {
    dateTime: time.toJSDate().toISOString(),
    ...(time.zone.tzid ? { timeZone: time.zone.tzid } : {}),
  };
}

function eventData(
  event: InstanceType<typeof ICAL.Event>,
  start: InstanceType<typeof ICAL.Time>,
  end: InstanceType<typeof ICAL.Time>,
  feed: CalendarFeed,
  allDay = start.isDate,
) {
  const url = event.component.getFirstPropertyValue("url");
  const updated =
    propertyDate(event.component, "last-modified") ?? propertyDate(event.component, "dtstamp");

  return {
    calendarFeed: feed.id,
    title: feed.displayTitle ?? event.summary,
    ...(feed.displayTitle ? { originalTitle: event.summary } : {}),
    ...(feed.color ? { color: feed.color } : {}),
    ...(event.description ? { description: event.description } : {}),
    ...(event.location ? { location: event.location } : {}),
    ...(typeof url === "string" ? { url } : {}),
    start: calendarDate(start, allDay),
    end: calendarDate(end, allDay),
    allDay,
    ...(updated ? { updated: updated.toISOString() } : {}),
  } satisfies CalendarEvent;
}

function expandEvent(
  event: InstanceType<typeof ICAL.Event>,
  start: Date,
  end: Date,
  feed: CalendarFeed,
): ParsedEvent[] {
  const status = event.component.getFirstPropertyValue("status");
  if (status === "CANCELLED" || event.isRecurrenceException()) return [];

  if (!event.isRecurring()) {
    const eventStart = event.startDate.toJSDate();
    const eventEnd = event.endDate.toJSDate();
    if (eventStart >= end || eventEnd <= start) return [];

    const updated =
      propertyDate(event.component, "last-modified") ?? propertyDate(event.component, "dtstamp");
    return [
      { id: event.uid, data: eventData(event, event.startDate, event.endDate, feed), updated },
    ];
  }

  const entries: ParsedEvent[] = [];
  const iterator = event.iterator();
  let occurrence: InstanceType<typeof ICAL.Time> | null;

  while ((occurrence = iterator.next())) {
    const details = event.getOccurrenceDetails(occurrence);
    const occurrenceStart = details.startDate.toJSDate();
    const occurrenceEnd = details.endDate.toJSDate();
    if (occurrenceStart >= end) break;
    if (occurrenceEnd <= start) continue;

    const occurrenceStatus = details.item.component.getFirstPropertyValue("status");
    if (occurrenceStatus === "CANCELLED") continue;

    const updated =
      propertyDate(details.item.component, "last-modified") ??
      propertyDate(details.item.component, "dtstamp");
    entries.push({
      id: `${event.uid}:${occurrence.toICALString()}`,
      data: eventData(
        details.item,
        details.startDate,
        details.endDate,
        feed,
        event.startDate.isDate,
      ),
      updated,
    });
  }

  return entries;
}

function parseCalendar(source: string, range: CalendarRange, feed: CalendarFeed): ParsedEvent[] {
  const { start, end } = rangeDates(range);
  const calendarComponent = new ICAL.Component(ICAL.parse(source));

  return calendarComponent
    .getAllSubcomponents("vevent")
    .flatMap((component) => expandEvent(new ICAL.Event(component), start, end, feed))
    .sort(compareEvents);
}

function compareEvents(first: ParsedEvent, second: ParsedEvent) {
  const firstStart = first.data.start.dateTime ?? first.data.start.date ?? "";
  const secondStart = second.data.start.dateTime ?? second.data.start.date ?? "";
  return firstStart.localeCompare(secondStart);
}

function cacheHint(feeds: LoadedCalendarFeed[]) {
  const lastModified = feeds
    .flatMap(({ feed, events }) => [feed.updatedAt, ...events.map(({ updated }) => updated)])
    .reduce<Date | undefined>((latest, updated) => {
      if (!updated) return latest;
      return !latest || updated > latest ? updated : latest;
    }, undefined);

  return {
    tags: ["ical", "calendar-feed", ...feeds.map(({ feed }) => `calendar-feed:${feed.id}`)],
    ...(lastModified ? { lastModified } : {}),
  };
}

export function calendarEventsLoader({
  getFeeds,
  fetch: fetchImplementation = globalThis.fetch,
}: CalendarEventsLoaderOptions): LiveLoader<
  CalendarEvent,
  CalendarEventEntryFilter,
  CalendarEventsFilter
> {
  async function loadFeed(feed: CalendarFeed, filter: CalendarRange): Promise<LoadedCalendarFeed> {
    const response = await fetchImplementation(feed.feedUrl);
    if (!response.ok) {
      throw new Error(`iCalendar feed returned ${response.status} ${response.statusText}.`);
    }

    return { feed, events: parseCalendar(await response.text(), filter, feed) };
  }

  async function loadEvents(filter: CalendarEventsFilter): Promise<LoadedCalendarFeed[]> {
    const feeds = (await getFeeds(filter.locale ?? "sv")).filter(
      (feed) => !filter.feedIds || filter.feedIds.includes(feed.id),
    );
    const results = await Promise.allSettled(feeds.map((feed) => loadFeed(feed, filter)));
    const loaded = results.flatMap((result) =>
      result.status === "fulfilled" ? [result.value] : [],
    );

    if (feeds.length > 0 && loaded.length === 0) {
      const failure = results.find((result) => result.status === "rejected");
      throw failure?.reason ?? new Error("Could not load any calendar feeds.");
    }

    return loaded;
  }

  function entry(feed: CalendarFeed, event: ParsedEvent): LiveDataEntry<CalendarEvent> {
    return {
      id: `${feed.id}:${event.id}`,
      data: event.data,
      cacheHint: {
        ...cacheHint([{ feed, events: [event] }]),
        tags: [
          "ical",
          "calendar-feed",
          `calendar-feed:${feed.id}`,
          `calendar-event:${feed.id}:${event.id}`,
        ],
      },
    };
  }

  return {
    name: "ical-calendar-events",
    async loadEntry({ filter }) {
      try {
        const feeds = await loadEvents({ locale: filter.locale, feedIds: [filter.feedId] });
        const feed = feeds.find((item) => item.feed.id === filter.feedId);
        const event = feed?.events.find((item) => item.id === filter.eventId);
        return feed && event ? entry(feed.feed, event) : undefined;
      } catch (cause) {
        return { error: new Error("Could not load the calendar event.", { cause }) };
      }
    },
    async loadCollection({ filter }) {
      try {
        const feeds = await loadEvents(filter ?? {});
        const events = feeds.flatMap(({ feed, events }) =>
          events.map((event) => ({ feed, event })),
        );
        return {
          entries: events
            .sort((first, second) => compareEvents(first.event, second.event))
            .map(({ feed, event }) => entry(feed, event)),
          cacheHint: cacheHint(feeds),
        };
      } catch (cause) {
        return { error: new Error("Could not load calendar events.", { cause }) };
      }
    },
  };
}
