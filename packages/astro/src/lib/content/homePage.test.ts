import { describe, expect, it } from "vitest";
import { selectHomePage, type HomePageSource } from "./homePage";

const legacy = { _id: "homePage", _updatedAt: "2026-01-01T00:00:00Z" };
const selected = { _id: "homepage-page", _updatedAt: "2026-01-02T00:00:00Z" };

describe("selectHomePage", () => {
  it("uses the page selected by site settings", () => {
    const source: HomePageSource = {
      _id: "siteSettings",
      _updatedAt: "2026-01-02T00:00:00Z",
      homePage: selected,
      legacyHomePage: legacy,
    };

    expect(selectHomePage(source)).toBe(selected);
  });

  it("falls back to the legacy singleton during migration", () => {
    const source: HomePageSource = {
      _id: "siteSettings",
      _updatedAt: "2026-01-01T00:00:00Z",
      homePage: null,
      legacyHomePage: legacy,
    };

    expect(selectHomePage(source)).toBe(legacy);
  });
});
