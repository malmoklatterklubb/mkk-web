export const locales = ["sv", "en"] as const;

export type Locale = (typeof locales)[number];

type LocalizedValue = {
  _key?: unknown;
  language?: unknown;
  value?: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLocalizedArray(value: unknown[]): value is LocalizedValue[] {
  return (
    value.length > 0 &&
    value.every(
      (item) =>
        isRecord(item) &&
        (item.language === "sv" ||
          item.language === "en" ||
          item._key === "sv" ||
          item._key === "en"),
    )
  );
}

function localizedItem(value: LocalizedValue[], locale: Locale) {
  return (
    value.find((item) => item.language === locale || item._key === locale) ??
    value.find((item) => item.language === "sv" || item._key === "sv")
  );
}

function isLocalizedSlug(value: Record<string, unknown>) {
  return locales.some((locale) => {
    const slug = value[locale];
    return isRecord(slug) && slug._type === "slug";
  });
}

/** Resolves every internationalized-array value, including values in Portable Text blocks. */
export function resolveLocalizedValues(value: unknown, locale: Locale): unknown {
  if (Array.isArray(value)) {
    if (isLocalizedArray(value)) {
      return resolveLocalizedValues(localizedItem(value, locale)?.value, locale);
    }

    return value.map((item) => resolveLocalizedValues(item, locale));
  }

  if (!isRecord(value)) return value;

  if (isLocalizedSlug(value)) return localizedSlug(value, locale);

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, resolveLocalizedValues(item, locale)]),
  );
}

export function localizedSlug(value: unknown, locale: Locale): string | undefined {
  if (!isRecord(value)) return undefined;
  const slug = value[locale];

  return isRecord(slug) && typeof slug.current === "string" ? slug.current : undefined;
}
