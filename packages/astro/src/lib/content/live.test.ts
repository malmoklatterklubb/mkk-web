import { describe, expect, it } from "vitest";
import { isLiveEntryNotFound } from "./live";

describe("isLiveEntryNotFound", () => {
  it("recognizes Astro live-entry not-found errors", () => {
    expect(isLiveEntryNotFound({ name: "LiveEntryNotFoundError" })).toBe(true);
    expect(isLiveEntryNotFound(new Error("Request failed"))).toBe(false);
  });
});
