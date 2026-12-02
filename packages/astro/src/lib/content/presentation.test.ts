import { EVENTS_LIST_TEXT_DEFAULTS, TODAY_BLOCK_LABEL_DEFAULTS } from "@mkk-web/shared";
import { describe, expect, it } from "vitest";
import {
  formatCalendarDay,
  formatCalendarTime,
  formatDate,
  formatTicketAvailability,
  resolveEventsListText,
  resolveTodayBlockLabels,
  stockholmDayRange,
} from "./presentation";

describe("formatDate", () => {
  it("formats dates for each supported locale", () => {
    expect(formatDate("2026-06-14T05:39:00.000Z", "sv")).toBe("14 juni 2026");
    expect(formatDate("2026-06-14T05:39:00.000Z", "en")).toBe("14 June 2026");
  });

  it("preserves invalid values instead of throwing", () => {
    expect(formatDate("not-a-date", "sv")).toBe("not-a-date");
  });

  it("formats calendar times in Stockholm time", () => {
    expect(formatCalendarTime("2026-06-14T05:39:00.000Z", "sv")).toBe("07:39");
    expect(formatCalendarTime("2026-12-14T05:39:00.000Z", "en")).toBe("06:39");
  });

  it("formats calendar days in Stockholm time for each supported locale", () => {
    expect(formatCalendarDay("2026-12-02", "sv")).toEqual({
      weekday: "onsdag",
      date: "2 december 2026",
    });
    expect(formatCalendarDay("2026-12-02T23:30:00.000Z", "en")).toEqual({
      weekday: "Thursday",
      date: "3 December 2026",
    });
  });

  it("uses Stockholm midnight on both sides of the daylight-saving transition", () => {
    expect(stockholmDayRange(new Date("2026-03-29T12:00:00.000Z"))).toEqual({
      timeMin: "2026-03-28T23:00:00.000Z",
      timeMax: "2026-03-29T22:00:00.000Z",
    });
    expect(stockholmDayRange(new Date("2026-10-25T12:00:00.000Z"))).toEqual({
      timeMin: "2026-10-24T22:00:00.000Z",
      timeMax: "2026-10-25T23:00:00.000Z",
    });
  });
});

describe("resolveTodayBlockLabels", () => {
  it("uses the shared defaults when labels are missing", () => {
    expect(resolveTodayBlockLabels(undefined, "sv")).toEqual(TODAY_BLOCK_LABEL_DEFAULTS.sv);
    expect(resolveTodayBlockLabels(undefined, "en")).toEqual(TODAY_BLOCK_LABEL_DEFAULTS.en);
  });

  it("uses stored plain strings without translating them", () => {
    const labels = { heading: "Custom heading", empty: "   " };

    expect(resolveTodayBlockLabels(labels, "sv").heading).toBe("Custom heading");
    expect(resolveTodayBlockLabels(labels, "en")).toEqual({
      ...TODAY_BLOCK_LABEL_DEFAULTS.en,
      heading: "Custom heading",
    });
  });

  it("ignores legacy localized label arrays", () => {
    const labels = {
      heading: [
        { _key: "sv", language: "sv", value: "SV rubrik" },
        { _key: "en", language: "en", value: "EN heading" },
      ],
    };

    expect(resolveTodayBlockLabels(labels, "en")).toEqual(TODAY_BLOCK_LABEL_DEFAULTS.en);
  });
});

describe("resolveEventsListText", () => {
  it("uses shared defaults when text is missing", () => {
    expect(resolveEventsListText(undefined, "sv")).toEqual(EVENTS_LIST_TEXT_DEFAULTS.sv);
    expect(resolveEventsListText(undefined, "en")).toEqual(EVENTS_LIST_TEXT_DEFAULTS.en);
  });

  it("uses editor text when it is present", () => {
    expect(
      resolveEventsListText(
        { title: "Custom title", description: "Custom description", empty: "Nothing here." },
        "sv",
      ),
    ).toEqual({ title: "Custom title", description: "Custom description", empty: "Nothing here." });
  });
});

describe("formatTicketAvailability", () => {
  it("formats precise and capped Fienta availability for each locale", () => {
    expect(formatTicketAvailability(1, "sv")).toBe("1 plats kvar");
    expect(formatTicketAvailability(2, "sv")).toBe("2 platser kvar");
    expect(formatTicketAvailability("many", "en")).toBe("Many places left");
  });

  it("formats sold-out and ended-sale states", () => {
    expect(formatTicketAvailability("soldOut", "sv")).toBe("Fullbokat");
    expect(formatTicketAvailability("saleEnded", "en")).toBe("Sales have ended");
  });
});
