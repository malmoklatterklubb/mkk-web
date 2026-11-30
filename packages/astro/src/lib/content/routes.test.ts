import { describe, expect, it } from "vitest";
import {
  destinationPath,
  homePath,
  localeFromPath,
  localizedContentPaths,
  newsPath,
} from "./routes";

describe("content routes", () => {
  it("uses localized page and news routes", () => {
    expect(homePath("sv")).toBe("/");
    expect(homePath("en")).toBe("/en/");
    expect(newsPath("sv")).toBe("/nyheter/");
    expect(newsPath("en")).toBe("/en/news/");
    expect(destinationPath({ _type: "page", slug: "topprepskurs" }, "sv")).toBe("/topprepskurs/");
    expect(destinationPath({ _type: "post", slug: "demo-evening" }, "en")).toBe(
      "/en/news/demo-evening/",
    );
  });

  it("does not create routes for unsupported content types", () => {
    expect(destinationPath({ _type: "section", slug: "styrelse" }, "sv")).toBeUndefined();
    expect(localeFromPath("/en/news/demo-evening/")).toBe("en");
    expect(localeFromPath("/nyheter/")).toBe("sv");
  });

  it("uses translated content routes and home fallbacks", () => {
    expect(localizedContentPaths("page", { sv: "klubben", en: "the-club" })).toEqual({
      sv: "/klubben/",
      en: "/en/the-club/",
    });
    expect(localizedContentPaths("post", { sv: "nyhet" })).toEqual({
      sv: "/nyheter/nyhet/",
      en: "/en/",
    });
  });
});
