import { describe, expect, it, vi } from "vitest";
import { fientaEventsLoader } from "./fienta";

const categories = [
  { id: "courses", title: "Courses", searchStrings: ["kurs", "workshop"], color: "green" as const },
  { id: "youth", title: "Youth", searchStrings: ["junior", "ungdom"], color: "violet" as const },
];

const payload = {
  data: [
    {
      id: 1,
      translations: { sv: { title: "  Klättrings\nKurs  " }, en: { title: "Climbing course" } },
      starts_at_utc: "2026-12-02T10:00:00Z",
      event_status: "scheduled",
      is_public: true,
      is_published: true,
      url: "https://fienta.com/climbing-course",
      updated_at: "2026-12-01T09:00:00Z",
    },
    {
      id: 2,
      translations: { sv: { title: "Ungdomsträning" } },
      starts_at_utc: "2026-12-03T10:00:00Z",
      event_status: "scheduled",
      is_public: true,
      is_published: true,
      url: "https://fienta.com/youth",
    },
    {
      id: 3,
      translations: { sv: { title: "Klättringskurs" } },
      starts_at_utc: "2026-12-01T08:00:00Z",
      event_status: "scheduled",
      is_public: true,
      is_published: true,
      url: "https://fienta.com/past",
    },
    {
      id: 4,
      translations: { sv: { title: "Klättringskurs" } },
      starts_at_utc: "2026-12-04T10:00:00Z",
      event_status: "cancelled",
      is_public: true,
      is_published: true,
      url: "https://fienta.com/cancelled",
    },
    {
      id: 5,
      translations: { sv: { title: "Klättringskurs" } },
      starts_at_utc: "2026-12-04T10:00:00Z",
      event_status: "scheduled",
      is_public: false,
      is_published: true,
      url: "https://fienta.com/private",
    },
    {
      id: 6,
      translations: { sv: { title: "Klättringskurs" } },
      starts_at_utc: "2026-12-04T10:00:00Z",
      event_status: "scheduled",
      is_public: true,
      is_published: false,
      url: "https://fienta.com/unpublished",
    },
  ],
};

describe("fientaEventsLoader", () => {
  it("loads matching, scheduled public upcoming events with localized titles", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(payload)));
    const loader = fientaEventsLoader({
      apiKey: "secret",
      fetch: fetch as unknown as typeof globalThis.fetch,
      now: () => new Date("2026-12-01T09:00:00Z"),
    });

    const result = await loader.loadCollection({
      collection: "fientaEvents",
      filter: { categories, locale: "sv" },
    });

    if ("error" in result) throw result.error;

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: "/api/v1/events",
        search: "?locale=sv&starts_from=2026-12-01+09%3A00%3A00",
      }),
      { headers: { Authorization: "Bearer secret" } },
    );
    expect(result.entries).toMatchObject([
      {
        id: "1",
        data: {
          title: "Klättrings\nKurs",
          startsAt: "2026-12-02T10:00:00Z",
          categories: [{ id: "courses", color: "green" }],
        },
      },
      {
        id: "2",
        data: { title: "Ungdomsträning", categories: [{ id: "youth", color: "violet" }] },
      },
    ]);
    expect(result.cacheHint?.tags).toContain("event-category:courses");
    expect(result.cacheHint?.lastModified).toEqual(new Date("2026-12-01T09:00:00Z"));
  });

  it("selects English event titles and falls back to Swedish", async () => {
    const loader = fientaEventsLoader({
      apiKey: "secret",
      fetch: vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify(payload))) as unknown as typeof fetch,
      now: () => new Date("2026-12-01T09:00:00Z"),
    });

    const result = await loader.loadCollection({
      collection: "fientaEvents",
      filter: { categories, locale: "en" },
    });

    if ("error" in result) throw result.error;
    expect(result.entries.map((entry) => entry.data.title)).toEqual([
      "Climbing course",
      "Ungdomsträning",
    ]);
  });

  it("maps ticket availability and preserves events when availability cannot be loaded", async () => {
    const availabilityPayload = {
      data: [1, true, 0, false, null].map((ticketsAvailable, index) => ({
        id: index + 1,
        translations: { sv: { title: `Klättringskurs ${index + 1}` } },
        starts_at_utc: `2026-12-0${index + 2}T10:00:00Z`,
        event_status: "scheduled",
        is_public: true,
        is_published: true,
        url: `https://fienta.com/course-${index + 1}`,
        ticketsAvailable,
      })),
    };
    const fetch = vi.fn((url: URL) => {
      if (!url.pathname.endsWith("/tickets-available")) {
        return Promise.resolve(new Response(JSON.stringify(availabilityPayload)));
      }

      const slug = url.pathname.split("/").at(-2);
      if (slug === "course-5") return Promise.resolve(new Response(null, { status: 502 }));

      const availability = availabilityPayload.data.find((event) => event.url.endsWith(slug ?? ""));
      return Promise.resolve(new Response(JSON.stringify(availability?.ticketsAvailable)));
    });
    const loader = fientaEventsLoader({
      apiKey: "secret",
      fetch: fetch as unknown as typeof globalThis.fetch,
      now: () => new Date("2026-12-01T09:00:00Z"),
    });

    const result = await loader.loadCollection({
      collection: "fientaEvents",
      filter: { categories: [categories[0]!], locale: "sv" },
    });

    if ("error" in result) throw result.error;
    expect(result.entries.map((entry) => entry.data.ticketsAvailable)).toEqual([
      1,
      "many",
      "soldOut",
      "saleEnded",
      undefined,
    ]);
  });

  it("returns a loader error when Fienta is unavailable", async () => {
    const loader = fientaEventsLoader({
      apiKey: "secret",
      fetch: vi
        .fn()
        .mockResolvedValue(new Response(null, { status: 502 })) as unknown as typeof fetch,
    });

    const result = await loader.loadCollection({
      collection: "fientaEvents",
      filter: { categories },
    });

    expect("error" in result && result.error.message).toBe("Could not load Fienta events.");
  });
});
