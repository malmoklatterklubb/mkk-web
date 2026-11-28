import { describe, expect, it } from "vitest";
import { resolveLocalizedValues } from "./localization";

describe("resolveLocalizedValues", () => {
  it("resolves nested localized values and Swedish fallback", () => {
    const value = {
      title: [
        { _key: "sv", value: "Svenska" },
        { _key: "en", value: "English" },
      ],
      content: [
        {
          _key: "image-1",
          _type: "image",
          alt: [{ language: "sv", value: "Klättrare" }],
        },
      ],
      slug: {
        _type: "localeSlug",
        sv: { _type: "slug", current: "svensk-sida" },
      },
    };

    expect(resolveLocalizedValues(value, "en")).toEqual({
      title: "English",
      content: [
        {
          _key: "image-1",
          _type: "image",
          alt: "Klättrare",
        },
      ],
      slug: undefined,
    });
  });

  it("does not mistake Portable Text blocks for localized arrays", () => {
    const value = [
      {
        _key: "block-1",
        _type: "block",
        children: [{ _key: "span-1", _type: "span", text: "Hej" }],
      },
    ];

    expect(resolveLocalizedValues(value, "sv")).toEqual(value);
  });
});
