import { TODAY_BLOCK_LABEL_DEFAULTS } from "@mkk-web/shared";
import { describe, expect, it } from "vitest";
import {
  formatCalendarTime,
  formatDate,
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
