import { TODAY_BLOCK_LABEL_DEFAULTS, todayBlockLabelKeys } from "@mkk-web/shared";
import { at, defineMigration, set } from "sanity/migrate";

type DocumentValue = Record<string, unknown>;
type Locale = "sv" | "en";

function isObject(value: unknown): value is DocumentValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function localizedValue(value: unknown, locale: Locale) {
  if (!Array.isArray(value)) return undefined;

  const values = value.filter(isObject);
  const localized =
    values.find((item) => item.language === locale || item._key === locale) ??
    values.find((item) => item.language === "sv" || item._key === "sv");

  return localized && "value" in localized ? localized.value : undefined;
}

function withTodayBlockLabels(value: unknown, locale: Locale) {
  if (!isObject(value) || value._type !== "todayBlock") return value;

  const labels = isObject(value.labels) ? { ...value.labels } : {};
  let changed = !isObject(value.labels);

  for (const key of todayBlockLabelKeys) {
    const label = labels[key];
    if (typeof label === "string" && label.trim()) continue;

    labels[key] = TODAY_BLOCK_LABEL_DEFAULTS[locale][key];
    changed = true;
  }

  return changed ? { ...value, labels } : value;
}

function plainLinks(value: unknown, locale: Locale) {
  if (!Array.isArray(value)) return value;

  return value.map((link) => {
    if (!isObject(link)) return link;
    const label = localizedValue(link.label, locale);
    return label === undefined ? link : { ...link, label };
  });
}

function plainBlock(value: unknown, locale: Locale) {
  if (!isObject(value)) return value;

  const block = { ...value };
  if (block._type === "image") {
    const alt = localizedValue(block.alt, locale);
    const caption = localizedValue(block.caption, locale);
    if (alt !== undefined) block.alt = alt;
    if (caption !== undefined) block.caption = caption;
  }

  if (block._type === "cta" || block._type === "mediaBlock") {
    const heading = localizedValue(block.heading, locale);
    const content = localizedValue(block.content, locale);
    if (heading !== undefined) block.heading = heading;
    if (content !== undefined) block.content = content;
  }

  if (block._type === "buttonGroup") {
    block.buttons = plainLinks(block.buttons, locale);
  }

  if (block._type === "cta") block.links = plainLinks(block.links, locale);

  if (block._type === "mediaBlock") {
    block.links = plainLinks(block.links, locale);
    if (Array.isArray(block.media)) {
      block.media = block.media.map((media) => plainBlock(media, locale));
    }
  }

  if (block._type === "todayBlock") return withTodayBlockLabels(block, locale);

  return block;
}

function plainPortableText(value: unknown) {
  if (!Array.isArray(value)) return undefined;

  let changed = false;
  const localizedContent = value.map((item) => {
    if (!isObject(item) || !Array.isArray(item.value)) return item;
    const locale = item.language === "en" || item._key === "en" ? "en" : "sv";
    const blocks = item.value.map((block) => plainBlock(block, locale));
    if (JSON.stringify(blocks) === JSON.stringify(item.value)) return item;
    changed = true;
    return { ...item, value: blocks };
  });

  return changed ? localizedContent : undefined;
}

function plainField(patches: ReturnType<typeof at>[], path: string, value: unknown) {
  const portableText = plainPortableText(value);
  if (portableText) patches.push(at(path, set(portableText)));
}

export default defineMigration({
  title: "Store Portable Text block values in their parent locale",
  documentTypes: ["homePage", "page", "post", "section"],
  migrate: {
    document(document) {
      const value = document as DocumentValue;
      const patches: ReturnType<typeof at>[] = [];

      plainField(patches, "content", value.content);
      if (value._type === "section") {
        plainField(patches, "description", value.description);
        plainField(patches, "recruitmentInfo", value.recruitmentInfo);
      }

      return patches;
    },
  },
});
