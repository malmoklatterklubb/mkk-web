import { describe, expect, it } from "vitest";
import { schemaTypes } from "./index";

describe("schemaTypes", () => {
  const names = schemaTypes.map((type) => type.name);

  function fieldNames(typeName: string) {
    const type = schemaTypes.find(({ name }) => name === typeName) as
      | { fields?: { name: string }[] }
      | undefined;

    return type?.fields?.map(({ name }) => name) ?? [];
  }

  function fieldType(typeName: string, fieldName: string) {
    const type = schemaTypes.find(({ name }) => name === typeName) as
      | { fields?: { name: string; type: string }[] }
      | undefined;

    return type?.fields?.find(({ name }) => name === fieldName)?.type;
  }

  function arrayMemberTypes(typeName: string) {
    const type = schemaTypes.find(({ name }) => name === typeName) as
      | { of?: { type?: string }[] }
      | undefined;

    return type?.of?.map(({ type }) => type) ?? [];
  }

  it("registers the planned content architecture", () => {
    expect(names).toEqual(
      expect.arrayContaining([
        "homePage",
        "page",
        "person",
        "post",
        "role",
        "section",
        "siteSettings",
        "localeSlug",
      ]),
    );
  });

  it("keeps organisation relationships on person roles only", () => {
    expect(names).not.toContain("activityArea");
    expect(names).not.toContain("activityAreaMember");
    expect(names).not.toContain("activityAreaRole");
    expect(fieldNames("section")).toEqual(["title", "slug", "description", "recruitmentInfo"]);
    expect(fieldNames("role")).toEqual([
      "title",
      "description",
      "section",
      "recruiting",
      "sortOrder",
    ]);
    expect(fieldNames("person")).toContain("roles");
  });

  it("uses field-level localized values for visitor-facing content", () => {
    expect(fieldType("page", "title")).toBe("internationalizedArrayString");
    expect(fieldType("page", "slug")).toBe("localeSlug");
    expect(fieldType("page", "content")).toBe("internationalizedArrayPortableText");
    expect(fieldType("person", "bio")).toBe("internationalizedArrayText");
    expect(fieldType("section", "description")).toBe("internationalizedArrayPortableText");
    expect(fieldType("role", "title")).toBe("internationalizedArrayString");
  });

  it("limits site navigation to pages with optional nested pages", () => {
    expect(fieldNames("navItem")).toEqual(["page", "children"]);
    expect(fieldNames("navItemChild")).toEqual(["page"]);
    expect(fieldType("navItem", "page")).toBe("reference");
    expect(fieldType("navItemChild", "page")).toBe("reference");
  });

  it("supports grouped footer links without nested pages", () => {
    expect(fieldNames("footerLinkGroup")).toEqual(["title", "links"]);
    expect(fieldType("footerLinkGroup", "title")).toBe("internationalizedArrayString");
    expect(fieldType("footerLinkGroup", "links")).toBe("array");
    expect(fieldNames("siteSettings")).toContain("footerLinkGroups");
  });

  it("registers reusable localized links for Portable Text blocks", () => {
    expect(fieldNames("contentLink")).toEqual(["label", "destination"]);
    expect(fieldType("contentLink", "label")).toBe("internationalizedArrayString");
    expect(fieldType("contentLink", "destination")).toBe("reference");
    expect(fieldNames("buttonLink")).toEqual(["label", "destination", "type"]);
    expect(fieldType("buttonLink", "type")).toBe("string");
  });

  it("allows the requested custom Portable Text blocks", () => {
    expect(arrayMemberTypes("portableText")).toEqual(
      expect.arrayContaining([
        "cta",
        "mediaBlock",
        "newsList",
        "buttonGroup",
        "todayBlock",
        "calendarBlock",
      ]),
    );
  });

  it("defines the requested Portable Text block fields", () => {
    expect(fieldNames("cta")).toEqual(["heading", "headingLevel", "content", "links", "type"]);
    expect(fieldType("cta", "heading")).toBe("internationalizedArrayString");
    expect(fieldType("cta", "content")).toBe("internationalizedArrayText");
    expect(fieldNames("mediaBlock")).toEqual([
      "media",
      "heading",
      "headingLevel",
      "content",
      "links",
    ]);
    expect(fieldType("mediaBlock", "media")).toBe("array");
    expect(fieldNames("newsList")).toEqual(["postCount"]);
    expect(fieldType("newsList", "postCount")).toBe("number");
    expect(fieldNames("buttonGroup")).toEqual(["buttons"]);
    expect(fieldType("buttonGroup", "buttons")).toBe("array");
    expect(fieldNames("todayBlock")).toEqual(["title"]);
    expect(fieldNames("calendarBlock")).toEqual(["internal"]);
  });
});
