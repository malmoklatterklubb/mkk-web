export type ContentLocale = "sv" | "en";
export type ContentType = "page" | "post";

export type LocalizedSlugs = Partial<Record<ContentLocale, string | null>>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pathFor(locale: ContentLocale, path: string) {
  return locale === "en" ? `/en${path}` : path;
}

export function homePath(locale: ContentLocale) {
  return locale === "en" ? "/en/" : "/";
}

export function newsPath(locale: ContentLocale) {
  return pathFor(locale, locale === "en" ? "/news/" : "/nyheter/");
}

export function localizedContentPaths(type: ContentType, slugs?: LocalizedSlugs) {
  return Object.fromEntries(
    (["sv", "en"] as const).map((locale) => {
      const slug = slugs?.[locale];
      if (!slug) return [locale, homePath(locale)];

      return [locale, destinationPath({ _type: type, slug }, locale) ?? homePath(locale)];
    }),
  ) as Record<ContentLocale, string>;
}

export function destinationPath(destination: unknown, locale: ContentLocale): string | undefined {
  if (!isRecord(destination) || typeof destination._type !== "string") return undefined;
  if (typeof destination.slug !== "string") return undefined;

  if (destination._type === "page") return pathFor(locale, `/${destination.slug}/`);
  if (destination._type === "post") {
    return pathFor(
      locale,
      locale === "en" ? `/news/${destination.slug}/` : `/nyheter/${destination.slug}/`,
    );
  }

  return undefined;
}

export function localeFromPath(pathname: string): ContentLocale {
  return pathname === "/en" || pathname.startsWith("/en/") ? "en" : "sv";
}
