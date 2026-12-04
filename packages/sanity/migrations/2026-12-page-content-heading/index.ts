import { randomUUID } from "node:crypto";
import { at, defineMigration, set, unset } from "sanity/migrate";

type DocumentValue = Record<string, unknown>;
type Locale = "sv" | "en";

function isRecord(value: unknown): value is DocumentValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function key() {
  return randomUUID().replaceAll("-", "");
}

function localeOf(value: DocumentValue): Locale | undefined {
  if (value.language === "sv" || value._key === "sv") return "sv";
  if (value.language === "en" || value._key === "en") return "en";
  return undefined;
}

function localizedText(value: unknown, locale: Locale) {
  if (!Array.isArray(value)) return undefined;

  const entries = value.filter(isRecord);
  const entry =
    entries.find((item) => localeOf(item) === locale) ??
    entries.find((item) => localeOf(item) === "sv");
  return typeof entry?.value === "string" && entry.value.trim() ? entry.value.trim() : undefined;
}

function textBlock(style: "h1" | "large", text: string) {
  return {
    _key: key(),
    _type: "block",
    children: [{ _key: key(), _type: "span", marks: [], text }],
    markDefs: [],
    style,
  };
}

function isBlockStyle(value: unknown, style: "h1" | "large") {
  return isRecord(value) && value._type === "block" && value.style === style;
}

function migrateBlocks(value: unknown, title: string, introduction?: string) {
  const blocks = Array.isArray(value) ? value : [];
  const h1 = blocks.find((block) => isBlockStyle(block, "h1"));
  const rest = blocks.filter((block) => block !== h1 && !isBlockStyle(block, "h1"));
  const hasLargeText = rest.some((block) => isBlockStyle(block, "large"));

  return [
    h1 ?? textBlock("h1", title),
    ...(introduction && !hasLargeText ? [textBlock("large", introduction)] : []),
    ...rest,
  ];
}

function migrateContent(content: unknown, titles: unknown, introductions: unknown) {
  const entries = Array.isArray(content) ? content : [];
  let changed = !Array.isArray(content);
  let hasSwedishContent = false;

  const migrated = entries.map((entry) => {
    if (!isRecord(entry)) return entry;

    const locale = localeOf(entry);
    if (!locale) return entry;
    if (locale === "sv") hasSwedishContent = true;

    const title = localizedText(titles, locale);
    if (!title) return entry;

    const blocks = migrateBlocks(entry.value, title, localizedText(introductions, locale));
    if (JSON.stringify(blocks) === JSON.stringify(entry.value)) return entry;

    changed = true;
    return { ...entry, value: blocks };
  });

  if (!hasSwedishContent) {
    const title = localizedText(titles, "sv");
    if (title) {
      migrated.push({
        _key: key(),
        _type: "internationalizedArrayPortableTextValue",
        language: "sv",
        value: migrateBlocks([], title, localizedText(introductions, "sv")),
      });
      changed = true;
    }
  }

  return changed ? migrated : undefined;
}

export default defineMigration({
  title: "Move page titles and introductions into Portable Text",
  documentTypes: ["page"],
  migrate: {
    document(document) {
      const value = document as DocumentValue;
      const patches: ReturnType<typeof at>[] = [];
      const content = migrateContent(value.content, value.title, value.introduction);

      if (content) patches.push(at("content", set(content)));
      if ("introduction" in value) patches.push(at("introduction", unset()));

      return patches;
    },
  },
});
