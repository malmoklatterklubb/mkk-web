import { describe, expect, it } from "vitest";
import { formatCalendarTime, formatDate, stockholmDayRange } from "./presentation";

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
