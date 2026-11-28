import type { LiveDataEntry } from "astro";
import type { LiveLoader } from "astro/loaders";
import ICAL from "ical.js";

type CalendarKind = "booking" | "opening-hours";

type CalendarRange = {
  timeMin?: string;
  timeMax?: string;
};

type CalendarDate = {
  date?: string;
  dateTime?: string;
  timeZone?: string;
};

export type CalendarEvent = {
  calendar: CalendarKind;
  title: string;
  description?: string;
  location?: string;
  url?: string;
  start: CalendarDate;
  end: CalendarDate;
  allDay: boolean;
  updated?: string;
};

type IcalLoaderOptions = {
  calendar: CalendarKind;
  url: string;
  fetch?: typeof globalThis.fetch;
};

type ParsedEvent = {
  id: string;
  data: CalendarEvent;
  updated?: Date;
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
  calendar: CalendarKind,
  allDay = start.isDate,
) {
  const url = event.component.getFirstPropertyValue("url");
  const updated =
    propertyDate(event.component, "last-modified") ?? propertyDate(event.component, "dtstamp");

  return {
    calendar,
    title: event.summary,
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
  calendar: CalendarKind,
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
      { id: event.uid, data: eventData(event, event.startDate, event.endDate, calendar), updated },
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
        calendar,
        event.startDate.isDate,
      ),
      updated,
    });
  }

  return entries;
}

function parseCalendar(
  source: string,
  range: CalendarRange,
  calendar: CalendarKind,
): ParsedEvent[] {
  const { start, end } = rangeDates(range);
  const calendarComponent = new ICAL.Component(ICAL.parse(source));

  return calendarComponent
    .getAllSubcomponents("vevent")
    .flatMap((component) => expandEvent(new ICAL.Event(component), start, end, calendar))
    .sort((first, second) => {
      const firstStart = first.data.start.dateTime ?? first.data.start.date ?? "";
      const secondStart = second.data.start.dateTime ?? second.data.start.date ?? "";
      return firstStart.localeCompare(secondStart);
    });
}

function cacheHint(events: ParsedEvent[], calendar: CalendarKind) {
  const lastModified = events.reduce<Date | undefined>((latest, event) => {
    if (!event.updated) return latest;
    return !latest || event.updated > latest ? event.updated : latest;
  }, undefined);

  return {
    tags: ["ical", `ical:${calendar}`],
    ...(lastModified ? { lastModified } : {}),
  };
}

export function icalLoader({
  calendar,
  url,
  fetch: fetchImplementation = globalThis.fetch,
}: IcalLoaderOptions): LiveLoader<CalendarEvent, { id: string }, CalendarRange> {
  async function loadEvents(range: CalendarRange) {
    const response = await fetchImplementation(url);
    if (!response.ok) {
      throw new Error(`iCalendar feed returned ${response.status} ${response.statusText}.`);
    }

    return parseCalendar(await response.text(), range, calendar);
  }

  function entry(event: ParsedEvent): LiveDataEntry<CalendarEvent> {
    return {
      id: event.id,
      data: event.data,
      cacheHint: {
        ...cacheHint([event], calendar),
        tags: ["ical", `ical:${calendar}`, `ical:${calendar}:${event.id}`],
      },
    };
  }

  return {
    name: `ical-${calendar}`,
    async loadEntry({ filter }) {
      try {
        const events = await loadEvents({});
        const event = events.find((item) => item.id === filter.id);
        return event ? entry(event) : undefined;
      } catch (cause) {
        return { error: new Error(`Could not load the ${calendar} calendar event.`, { cause }) };
      }
    },
    async loadCollection({ filter }) {
      try {
        const events = await loadEvents(filter ?? {});
        return {
          entries: events.map(entry),
          cacheHint: cacheHint(events, calendar),
        };
      } catch (cause) {
        return { error: new Error(`Could not load the ${calendar} calendar.`, { cause }) };
      }
    },
  };
}
