import { colorKeys, colorShadeKeys, colorTitle } from "@mkk-web/shared";
import { describe, expect, it } from "vitest";
import { validatePageContent } from "./documents/page";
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

  function blockStyles(typeName: string) {
    const type = schemaTypes.find(({ name }) => name === typeName) as
      | { of?: { type?: string; styles?: { value: string }[] }[] }
      | undefined;

    return type?.of?.find(({ type }) => type === "block")?.styles?.map(({ value }) => value) ?? [];
  }

  type TestSchemaField = {
    name: string;
    type?: string;
    initialValue?: unknown;
    options?: { list?: { title: string; value: string }[] };
    fields?: TestSchemaField[];
  };

  function nestedField(typeName: string, fieldName: string) {
    const type = schemaTypes.find(({ name }) => name === typeName) as
      | { fields?: TestSchemaField[] }
      | undefined;

    return type?.fields?.find(({ name }) => name === fieldName);
  }

  it("registers the planned content architecture", () => {
    expect(names).toEqual(
      expect.arrayContaining([
        "page",
        "post",
        "role",
        "section",
        "calendarFeed",
        "eventCategory",
        "siteSettings",
        "localeSlug",
      ]),
    );
  });

  it("keeps organisation definitions on roles and sections", () => {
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
  });

  it("uses field-level localized values for visitor-facing content", () => {
    expect(fieldType("page", "title")).toBe("internationalizedArrayString");
    expect(fieldType("page", "slug")).toBe("localeSlug");
    expect(fieldType("page", "content")).toBe("internationalizedArrayPortableText");
    expect(fieldType("section", "description")).toBe("internationalizedArrayPortableText");
    expect(fieldType("role", "title")).toBe("internationalizedArrayString");
    expect(fieldType("calendarFeed", "displayTitle")).toBe("internationalizedArrayString");
  });

  it("requires one leading H1 in each page content language", () => {
    const h1 = { _type: "block", style: "h1" };
    const paragraph = { _type: "block", style: "normal" };

    expect(
      validatePageContent([
        { language: "sv", value: [h1, paragraph] },
        { language: "en", value: [h1, paragraph] },
      ]),
    ).toBe(true);
    expect(validatePageContent([{ language: "sv", value: [paragraph] }])).not.toBe(true);
    expect(validatePageContent([{ language: "sv", value: [h1, h1] }])).not.toBe(true);
  });

  it("offers predefined event colors for calendar feeds", () => {
    const color = nestedField("calendarFeed", "color");

    expect(color?.type).toBe("string");
    expect(color?.options?.list?.map(({ value }) => value)).toEqual([...colorKeys]);
    expect(color?.initialValue).toBe("blue");
  });

  it("defines reusable categories for Fienta events", () => {
    expect(fieldNames("eventCategory")).toEqual(["title", "searchStrings", "color"]);
    expect(fieldType("eventCategory", "title")).toBe("internationalizedArrayString");
    expect(fieldType("eventCategory", "searchStrings")).toBe("array");

    const color = nestedField("eventCategory", "color");
    expect(color?.options?.list?.map(({ value }) => value)).toEqual([...colorKeys]);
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

  it("selects the homepage through a page reference", () => {
    expect(fieldType("siteSettings", "homePage")).toBe("reference");
  });

  it("keeps Portable Text block link labels scoped to their localized parent field", () => {
    expect(fieldNames("contentLink")).toEqual(["label", "destination"]);
    expect(fieldType("contentLink", "label")).toBe("string");
    expect(fieldType("contentLink", "destination")).toBe("reference");
    expect(fieldNames("buttonLink")).toEqual(["label", "destination", "type"]);
    expect(fieldType("buttonLink", "label")).toBe("string");
    expect(fieldType("buttonLink", "type")).toBe("string");
  });

  it("allows the requested custom Portable Text blocks", () => {
    expect(arrayMemberTypes("portableText")).toEqual(
      expect.arrayContaining([
        "accordion",
        "cta",
        "mediaBlock",
        "newsList",
        "buttonGroup",
        "todayBlock",
        "calendarBlock",
        "eventsList",
        "table",
        "textBoxes",
        "youtubeVideo",
      ]),
    );
  });

  it("defines the requested Portable Text block fields", () => {
    expect(fieldNames("cta")).toEqual([
      "heading",
      "headingLevel",
      "content",
      "links",
      "background",
    ]);
    expect(fieldType("cta", "heading")).toBe("string");
    expect(fieldType("cta", "content")).toBe("text");

    const background = nestedField("cta", "background");
    expect(background?.options?.list?.map(({ value }) => value)).toEqual([...colorShadeKeys(3)]);
    expect(background?.options?.list?.map(({ title }) => title)).toEqual(colorKeys.map(colorTitle));
    expect(background?.initialValue).toBe("yellow-3");
    expect(fieldNames("mediaBlock")).toEqual([
      "media",
      "heading",
      "headingLevel",
      "content",
      "links",
    ]);
    expect(fieldType("mediaBlock", "media")).toBe("array");
    expect(fieldType("mediaBlock", "heading")).toBe("string");
    expect(fieldType("mediaBlock", "content")).toBe("text");
    expect(fieldNames("newsList")).toEqual(["postCount"]);
    expect(fieldType("newsList", "postCount")).toBe("number");
    expect(fieldNames("buttonGroup")).toEqual(["buttons"]);
    expect(fieldType("buttonGroup", "buttons")).toBe("array");
    expect(fieldNames("todayBlock")).toEqual([
      "title",
      "description",
      "calendarFeeds",
      "buttons",
      "labels",
    ]);
    expect(fieldType("todayBlock", "description")).toBe("text");
    expect(fieldType("todayBlock", "calendarFeeds")).toBe("array");
    expect(fieldType("todayBlock", "buttons")).toBe("array");
    expect(fieldNames("calendarBlock")).toEqual(["internal"]);
    expect(fieldNames("eventsList")).toEqual(["title", "description", "categories", "empty"]);
    expect(fieldType("eventsList", "title")).toBe("string");
    expect(fieldType("eventsList", "description")).toBe("text");
    expect(fieldType("eventsList", "categories")).toBe("array");
    expect(fieldType("eventsList", "empty")).toBe("string");
    expect(fieldNames("textBoxes")).toEqual(["boxes"]);
    expect(fieldType("textBoxes", "boxes")).toBe("array");
    expect(fieldNames("textBox")).toEqual(["colour", "heading", "headingLevel", "body", "buttons"]);
    expect(fieldType("textBox", "body")).toBe("simpleText");
    expect(fieldType("textBox", "buttons")).toBe("array");
    const textBoxColour = nestedField("textBox", "colour");
    expect(textBoxColour?.initialValue).toBe("neutral");
    expect(textBoxColour?.options?.list?.map(({ value }) => value)).toEqual([
      "neutral",
      ...colorShadeKeys(3),
    ]);
    expect(fieldType("accordion", "items")).toBe("array");
    expect(blockStyles("simpleText")).toEqual(["normal"]);
  });

  it("stores editable plain labels on today blocks", () => {
    const labels = nestedField("todayBlock", "labels");
    const fields = (labels?.fields ?? []) as { name: string; type: string }[];

    expect(labels?.type).toBe("object");
    expect(fields.map(({ name }) => name)).toEqual([
      "heading",
      "allDay",
      "empty",
      "failed",
      "loading",
    ]);
    expect(fields.every(({ type }) => type === "string")).toBe(true);
    expect(labels?.initialValue).toBeUndefined();
  });
});
