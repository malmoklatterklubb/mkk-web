import { describe, expect, it, vi } from "vitest";
import { icalLoader } from "./ical";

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

describe("icalLoader", () => {
  it("expands recurring events, excludes cancelled events, and normalizes all-day events", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(calendar));
    const loader = icalLoader({
      calendar: "booking",
      url: "https://example.com/calendar.ics",
      fetch: fetch as unknown as typeof globalThis.fetch,
    });

    const result = await loader.loadCollection({
      collection: "bookings",
      filter: {
        timeMin: "2026-11-28T00:00:00.000Z",
        timeMax: "2026-12-01T00:00:00.000Z",
      },
    });

    if ("error" in result) throw result.error;

    expect(fetch).toHaveBeenCalledWith("https://example.com/calendar.ics");
    expect(result.entries).toMatchObject([
      {
        id: "booking-1",
        data: { calendar: "booking", allDay: false, title: "Private booking" },
      },
      {
        id: "open-hours:20261129",
        data: { calendar: "booking", allDay: true, start: { date: "2026-11-29" }, title: "Open" },
      },
      {
        id: "open-hours:20261130",
        data: { calendar: "booking", allDay: true, start: { date: "2026-11-30" }, title: "Open" },
      },
    ]);
    expect(result.cacheHint?.tags).toContain("ical:booking");
  });

  it("returns loader errors for unavailable feeds", async () => {
    const loader = icalLoader({
      calendar: "opening-hours",
      url: "https://example.com/calendar.ics",
      fetch: vi
        .fn()
        .mockResolvedValue(new Response(null, { status: 502 })) as unknown as typeof fetch,
    });
    const result = await loader.loadCollection({ collection: "openingHours" });

    expect("error" in result && result.error.message).toBe(
      "Could not load the opening-hours calendar.",
    );
  });
});
