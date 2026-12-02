import { describe, expect, it, vi } from "vitest";
import { calendarEventsLoader } from "./ical";

const calendar = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
UID:booking-1
DTSTAMP:20261127T100000Z
DTSTART:20261128T090000Z
DTEND:20261128T110000Z
SUMMARY:Private booking
END:VEVENT
BEGIN:VEVENT
UID:open-hours
DTSTART;VALUE=DATE:20261129
DTEND;VALUE=DATE:20261130
RRULE:FREQ=DAILY;COUNT=2
SUMMARY:Open
END:VEVENT
BEGIN:VEVENT
UID:cancelled
STATUS:CANCELLED
DTSTART:20261129T100000Z
DTEND:20261129T110000Z
SUMMARY:Cancelled
END:VEVENT
END:VCALENDAR`;

describe("calendarEventsLoader", () => {
  it("expands recurring events, excludes cancelled events, normalizes all-day events, and overrides titles", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(calendar));
    const loader = calendarEventsLoader({
      getFeeds: async () => [
        {
          id: "feed-1",
          feedUrl: "https://example.com/calendar.ics",
          color: "green",
          displayTitle: "Klättring",
        },
      ],
      fetch: fetch as unknown as typeof globalThis.fetch,
    });

    const result = await loader.loadCollection({
      collection: "calendarEvents",
      filter: {
        locale: "sv",
        timeMin: "2026-11-28T00:00:00.000Z",
        timeMax: "2026-12-01T00:00:00.000Z",
      },
    });

    if ("error" in result) throw result.error;

    expect(fetch).toHaveBeenCalledWith("https://example.com/calendar.ics");
    expect(result.entries).toMatchObject([
      {
        id: "feed-1:booking-1",
        data: {
          calendarFeed: "feed-1",
          allDay: false,
          color: "green",
          title: "Klättring",
          originalTitle: "Private booking",
        },
      },
      {
        id: "feed-1:open-hours:20261129",
        data: {
          calendarFeed: "feed-1",
          allDay: true,
          start: { date: "2026-11-29" },
          title: "Klättring",
          originalTitle: "Open",
        },
      },
      {
        id: "feed-1:open-hours:20261130",
        data: {
          calendarFeed: "feed-1",
          allDay: true,
          start: { date: "2026-11-30" },
          title: "Klättring",
          originalTitle: "Open",
        },
      },
    ]);
    expect(result.cacheHint?.tags).toContain("calendar-feed:feed-1");
  });

  it("uses source titles when a feed has no display-title override", async () => {
    const loader = calendarEventsLoader({
      getFeeds: async () => [{ id: "feed-1", feedUrl: "https://example.com/calendar.ics" }],
      fetch: vi.fn().mockResolvedValue(new Response(calendar)) as unknown as typeof fetch,
    });
    const result = await loader.loadCollection({
      collection: "calendarEvents",
      filter: {
        timeMin: "2026-11-28T00:00:00.000Z",
        timeMax: "2026-11-29T00:00:00.000Z",
      },
    });

    if ("error" in result) throw result.error;
    expect(result.entries[0]?.data.title).toBe("Private booking");
    expect(result.entries[0]?.data.color).toBeUndefined();
  });

  it("loads only the calendar feeds selected by a Today block", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(calendar));
    const loader = calendarEventsLoader({
      getFeeds: async () => [
        { id: "selected", feedUrl: "https://example.com/selected.ics" },
        { id: "unselected", feedUrl: "https://example.com/unselected.ics" },
      ],
      fetch: fetch as unknown as typeof fetch,
    });
    const result = await loader.loadCollection({
      collection: "calendarEvents",
      filter: {
        feedIds: ["selected"],
        timeMin: "2026-11-28T00:00:00.000Z",
        timeMax: "2026-11-29T00:00:00.000Z",
      },
    });

    if ("error" in result) throw result.error;
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("https://example.com/selected.ics");
    expect(result.entries.every((entry) => entry.id.startsWith("selected:"))).toBe(true);
  });

  it("returns loader errors for unavailable feeds", async () => {
    const loader = calendarEventsLoader({
      getFeeds: async () => [{ id: "feed-1", feedUrl: "https://example.com/calendar.ics" }],
      fetch: vi
        .fn()
        .mockResolvedValue(new Response(null, { status: 502 })) as unknown as typeof fetch,
    });
    const result = await loader.loadCollection({
      collection: "calendarEvents",
      filter: {},
    });

    expect("error" in result && result.error.message).toBe("Could not load calendar events.");
  });

  it("returns events from available feeds when another feed is unavailable", async () => {
    const loader = calendarEventsLoader({
      getFeeds: async () => [
        { id: "available", feedUrl: "https://example.com/available.ics" },
        { id: "unavailable", feedUrl: "https://example.com/unavailable.ics" },
      ],
      fetch: vi
        .fn()
        .mockImplementation((url: string) =>
          Promise.resolve(
            url === "https://example.com/available.ics"
              ? new Response(calendar)
              : new Response(null, { status: 502 }),
          ),
        ) as unknown as typeof fetch,
    });
    const result = await loader.loadCollection({
      collection: "calendarEvents",
      filter: {
        timeMin: "2026-11-28T00:00:00.000Z",
        timeMax: "2026-11-29T00:00:00.000Z",
      },
    });

    if ("error" in result) throw result.error;
    expect(result.entries).not.toHaveLength(0);
    expect(result.entries.every((entry) => entry.id.startsWith("available:"))).toBe(true);
    expect(result.cacheHint?.tags).toContain("calendar-feed:available");
    expect(result.cacheHint?.tags).not.toContain("calendar-feed:unavailable");
  });
});
