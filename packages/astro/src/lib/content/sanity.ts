import { isColorKey } from "@mkk-web/shared";
import type { LiveDataEntry } from "astro";
import type { LiveLoader, Loader, LoaderContext } from "astro/loaders";
import { sanityClient } from "sanity:client";
import { defineQuery } from "groq";
import type { CalendarFeed } from "./ical";
import { locales, localizedSlug, resolveLocalizedValues, type Locale } from "./localization";

const publishedSanityClient = sanityClient.withConfig({ perspective: "published" });

type SanityDocument = Record<string, unknown> & {
  _id: string;
  _updatedAt: string;
};

type HomePageSource = {
  homePage?: SanityDocument | null;
};

type LocalizedEntryFilter = { locale: Locale };
type LocalizedCollectionFilter = { locale?: Locale };
type LocalizedSlugFilter = { locale: Locale; slug: string };

const PORTABLE_TEXT = `
  content[]{
    ...,
    "value": value[]{
      ...,
      markDefs[]{
        ...,
        "internalLink": internalLink->{_type, slug}
      },
      _type == "buttonGroup" => {
        ...,
        buttons[]{
          ...,
          "destination": destination->{_type, slug}
        }
      },
      _type == "cta" => {
        ...,
        links[]{
          ...,
          "destination": destination->{_type, slug}
        }
      },
      _type == "mediaBlock" => {
        ...,
        media[]{
          ...,
          "assetUrl": asset->url
        },
        links[]{
          ...,
          "destination": destination->{_type, slug}
        }
      },
      _type == "newsList" => {
        ...,
        "posts": *[_type == "post" && defined(publishedAt)] | order(publishedAt desc, _id asc)[0...100]{
          _id,
          _type,
          title,
          slug,
          publishedAt,
          excerpt,
          mainImage
        }
      },
      _type == "eventsList" => {
        ...,
        "categories": categories[]->{
          _id,
          title,
          searchStrings,
          color
        }
      },
      _type == "accordion" => {
        ...,
        items[]{
          ...,
          content[]{
            ...,
            markDefs[]{
              ...,
              "internalLink": internalLink->{_type, slug}
            }
          }
        }
      },
      _type == "textBoxes" => {
        ...,
        boxes[]{
          ...,
          body[]{
            ...,
            markDefs[]{
              ...,
              "internalLink": internalLink->{_type, slug}
            }
          },
          buttons[]{
            ...,
            "destination": destination->{_type, slug}
          }
        }
      },
      _type == "sectionReference" => {
        ...,
        "section": section->{_id, _type, title, slug}
      },
      _type == "table" => {
        ...,
        rows[]{
          ...,
          cells[]{
            ...,
            value[]{
              ...,
              markDefs[]{
                ...,
                "internalLink": internalLink->{_type, slug}
              }
            }
          }
        }
      },
      _type == "todayBlock" => {
        ...,
        "calendarFeeds": calendarFeeds[]->{_id},
        buttons[]{
          ...,
          "destination": destination->{_type, slug}
        }
      }
    }
  }
`;

const HOME_PAGE_FIELDS = `
  _id,
  _updatedAt,
  title,
  slug,
  ${PORTABLE_TEXT},
  seo
`;

const HOME_PAGE_QUERY = defineQuery(`*[_id == "siteSettings"][0]{
  _id,
  _updatedAt,
  "homePage": homePage->{${HOME_PAGE_FIELDS}}
}`);

const SITE_SETTINGS_QUERY = defineQuery(`*[_id == "siteSettings"][0]{
  _id,
  _updatedAt,
  siteTitle,
  siteDescription,
  contactInfo,
  "homePage": homePage->{_id, title, slug},
  "navigation": navigation[]{
    _key,
    "page": page->{_id, title, slug},
    "children": children[]{_key, "page": page->{_id, title, slug}}
  },
  "footerLinkGroups": footerLinkGroups[]{
    _key,
    title,
    "links": links[]{_key, "page": page->{_id, title, slug}}
  }
}`);

const ROLES_QUERY = defineQuery(`*[_type == "role"] | order(sortOrder asc, _id asc){
  _id,
  _updatedAt,
  title,
  description,
  recruiting,
  sortOrder,
  "section": section->{_id, title, slug}
}`);

const COMMITTEES_QUERY = defineQuery(`*[_type == "section"] | order(_id asc){
  _id,
  _updatedAt,
  title,
  slug,
  description,
  recruitmentInfo
}`);

const PAGES_QUERY =
  defineQuery(`*[_type == "page" && defined(slug[$locale].current) && !(_id == *[_id == "siteSettings"][0].homePage._ref)] | order(_id asc){
  _id,
  _updatedAt,
  title,
  slug,
  featuredImage,
  "parent": parent->{_id, _type, title, slug},
  ${PORTABLE_TEXT},
  seo
}`);

const PAGE_BY_SLUG_QUERY = defineQuery(`*[_type == "page" && slug[$locale].current == $slug][0]{
  _id,
  _updatedAt,
  "isHomePage": _id == *[_id == "siteSettings"][0].homePage._ref,
  title,
  slug,
  featuredImage,
  "parent": parent->{_id, _type, title, slug},
  ${PORTABLE_TEXT},
  seo
}`);

const NEWS_QUERY =
  defineQuery(`*[_type == "post" && defined(publishedAt) && defined(slug[$locale].current)] | order(publishedAt desc, _id asc)[0...100]{
  _id,
  _updatedAt,
  title,
  slug,
  publishedAt,
  mainImage,
  excerpt,
  ${PORTABLE_TEXT},
  seo
}`);

const NEWS_BY_SLUG_QUERY = defineQuery(`*[_type == "post" && slug[$locale].current == $slug][0]{
  _id,
  _updatedAt,
  title,
  slug,
  publishedAt,
  mainImage,
  excerpt,
  ${PORTABLE_TEXT},
  seo
}`);

const CALENDAR_FEEDS_QUERY = defineQuery(`*[_type == "calendarFeed"] | order(_id asc){
  _id,
  _updatedAt,
  feedUrl,
  color,
  displayTitle
}`);

function cacheHint(document: SanityDocument, ...tags: string[]) {
  const lastModified = new Date(document._updatedAt);

  return {
    tags: ["sanity", ...tags],
    ...(Number.isNaN(lastModified.valueOf()) ? {} : { lastModified }),
  };
}

function localizeDocument(document: SanityDocument, locale: Locale) {
  const localized = resolveLocalizedValues(document, locale) as Record<string, unknown>;
  const { _id, _updatedAt, slug: _slug, ...data } = localized;
  const localizedSlugs =
    "slug" in document
      ? {
          sv: localizedSlug(document.slug, "sv"),
          en: localizedSlug(document.slug, "en"),
        }
      : undefined;

  return {
    id: _id as string,
    data: {
      ...data,
      locale,
      ...("slug" in document ? { slug: localizedSlug(document.slug, locale) } : {}),
      ...(localizedSlugs ? { localizedSlugs } : {}),
    },
  };
}

async function replaceEntries(
  context: LoaderContext,
  entries: Array<{ id: string; data: Record<string, unknown> }>,
) {
  context.store.clear();

  for (const entry of entries) {
    context.store.set({
      id: entry.id,
      data: await context.parseData(entry),
    });
  }
}

function buildLocalizedSanityLoader(name: string, query: string): Loader {
  return {
    name,
    async load(context) {
      const documents = await publishedSanityClient.fetch<SanityDocument[]>(query);
      const entries = documents.flatMap((document) =>
        locales.map((locale) => {
          const entry = localizeDocument(document, locale);
          return { id: `${entry.id}:${locale}`, data: entry.data };
        }),
      );

      await replaceEntries(context, entries);
    },
  };
}

function sanityError(message: string, cause: unknown) {
  return new Error(message, { cause });
}

function liveEntry(document: SanityDocument, locale: Locale, ...tags: string[]): LiveDataEntry {
  const entry = localizeDocument(document, locale);

  return {
    ...entry,
    cacheHint: cacheHint(document, ...tags, `${tags.at(-1)}:${entry.id}`),
  };
}

export function siteSettingsLoader(): Loader {
  return {
    name: "sanity-site-settings",
    async load(context) {
      const document = await publishedSanityClient.fetch<SanityDocument | null>(
        SITE_SETTINGS_QUERY,
      );
      if (!document) {
        await replaceEntries(context, []);
        return;
      }

      await replaceEntries(
        context,
        locales.map((locale) => {
          const entry = localizeDocument(document, locale);
          return { id: locale, data: entry.data };
        }),
      );
    },
  };
}

export function rolesLoader(): Loader {
  return buildLocalizedSanityLoader("sanity-roles", ROLES_QUERY);
}

export function committeesLoader(): Loader {
  return buildLocalizedSanityLoader("sanity-committees", COMMITTEES_QUERY);
}

export function homePageLoader(): LiveLoader<Record<string, unknown>, LocalizedEntryFilter> {
  return {
    name: "sanity-home-page",
    async loadEntry({ filter }) {
      try {
        const source = await publishedSanityClient.fetch<HomePageSource | null>(HOME_PAGE_QUERY);
        const document = source?.homePage;
        return document
          ? liveEntry(document, filter.locale, "home-page", "site-settings", `page:${document._id}`)
          : undefined;
      } catch (cause) {
        return { error: sanityError("Could not load the home page from Sanity.", cause) };
      }
    },
    async loadCollection() {
      try {
        const source = await publishedSanityClient.fetch<HomePageSource | null>(HOME_PAGE_QUERY);
        const document = source?.homePage;
        if (!document) return { entries: [] };

        return {
          entries: locales.map((locale) =>
            liveEntry(document, locale, "home-page", "site-settings", `page:${document._id}`),
          ),
          cacheHint: cacheHint(document, "home-page", "site-settings", `page:${document._id}`),
        };
      } catch (cause) {
        return { error: sanityError("Could not load the home page from Sanity.", cause) };
      }
    },
  };
}

function localizedDocumentLoader(
  name: string,
  collectionTag: string,
  collectionQuery: string,
  entryQuery: string,
  ...dependencyTags: string[]
): LiveLoader<Record<string, unknown>, LocalizedSlugFilter, LocalizedCollectionFilter> {
  return {
    name,
    async loadEntry({ filter }) {
      try {
        const document = await publishedSanityClient.fetch<SanityDocument | null>(
          entryQuery,
          filter,
        );
        return document
          ? liveEntry(document, filter.locale, collectionTag, ...dependencyTags)
          : undefined;
      } catch (cause) {
        return { error: sanityError(`Could not load ${collectionTag} from Sanity.`, cause) };
      }
    },
    async loadCollection({ filter }) {
      const locale = filter?.locale ?? "sv";

      try {
        const documents = await publishedSanityClient.fetch<SanityDocument[]>(collectionQuery, {
          locale,
        });
        return {
          entries: documents.map((document) =>
            liveEntry(document, locale, collectionTag, ...dependencyTags),
          ),
          cacheHint: { tags: ["sanity", collectionTag, ...dependencyTags] },
        };
      } catch (cause) {
        return { error: sanityError(`Could not load ${collectionTag} from Sanity.`, cause) };
      }
    },
  };
}

export function pagesLoader() {
  return localizedDocumentLoader(
    "sanity-pages",
    "pages",
    PAGES_QUERY,
    PAGE_BY_SLUG_QUERY,
    "site-settings",
  );
}

export function newsLoader() {
  return localizedDocumentLoader("sanity-news", "news", NEWS_QUERY, NEWS_BY_SLUG_QUERY);
}

export async function getCalendarFeeds(locale: Locale): Promise<CalendarFeed[]> {
  const documents = await publishedSanityClient.fetch<SanityDocument[]>(CALENDAR_FEEDS_QUERY);

  return documents.flatMap((document) => {
    if (typeof document.feedUrl !== "string") return [];

    const localized = resolveLocalizedValues(document, locale) as Record<string, unknown>;
    const updatedAt = new Date(document._updatedAt);

    return [
      {
        id: document._id,
        feedUrl: document.feedUrl,
        ...(isColorKey(document.color) ? { color: document.color } : {}),
        ...(typeof localized.displayTitle === "string"
          ? { displayTitle: localized.displayTitle }
          : {}),
        ...(Number.isNaN(updatedAt.valueOf()) ? {} : { updatedAt }),
      },
    ];
  });
}
