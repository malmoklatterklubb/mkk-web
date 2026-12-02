import { isColorShadeKey, type ColorShadeKey } from "@mkk-web/shared";
import { at, defineMigration, set } from "sanity/migrate";

type DocumentValue = Record<string, unknown>;

const legacyBackgrounds: Record<string, ColorShadeKey<3>> = {
  info: "blue-3",
  success: "green-3",
  warning: "yellow-3",
};

function isObject(value: unknown): value is DocumentValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function migrateCta(value: unknown) {
  if (!isObject(value) || value._type !== "cta") return value;

  const { background: existingBackground, type, ...cta } = value;
  const background = isColorShadeKey(existingBackground, 3)
    ? existingBackground
    : typeof type === "string" && type in legacyBackgrounds
      ? legacyBackgrounds[type]
      : "yellow-3";

  if (background === existingBackground && !("type" in value)) return value;

  return { ...cta, background };
}

function migratePortableText(value: unknown) {
  if (!Array.isArray(value)) return undefined;

  let changed = false;
  const localizedContent = value.map((item) => {
    if (!isObject(item) || !Array.isArray(item.value)) return item;

    let blockChanged = false;
    const blocks = item.value.map((block) => {
      const migratedBlock = migrateCta(block);
      if (migratedBlock !== block) blockChanged = true;
      return migratedBlock;
    });

    if (!blockChanged) return item;

    changed = true;
    return { ...item, value: blocks };
  });

  return changed ? localizedContent : undefined;
}

function migrateField(patches: ReturnType<typeof at>[], path: string, value: unknown) {
  const portableText = migratePortableText(value);
  if (portableText) patches.push(at(path, set(portableText)));
}

export default defineMigration({
  title: "Replace CTA types with background colors",
  documentTypes: ["page", "post", "section"],
  migrate: {
    document(document) {
      const value = document as DocumentValue;
      const patches: ReturnType<typeof at>[] = [];

      migrateField(patches, "content", value.content);
      if (value._type === "section") {
        migrateField(patches, "description", value.description);
        migrateField(patches, "recruitmentInfo", value.recruitmentInfo);
      }

      return patches;
    },
  },
});
