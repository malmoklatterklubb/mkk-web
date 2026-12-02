import { colorKeys } from "@mkk-web/shared";
import { FIENTA_API_KEY } from "astro:env/server";
import { defineLiveCollection } from "astro:content";
import { z } from "astro/zod";
import { calendarEventsLoader } from "./lib/content/ical";
import { fientaEventsLoader } from "./lib/content/fienta";
import { getCalendarFeeds, homePageLoader, newsLoader, pagesLoader } from "./lib/content/sanity";

const locale = z.enum(["sv", "en"]);
const localizedSlugs = z.object({ sv: z.string().nullish(), en: z.string().nullish() });
const portableText = z.unknown();
const sanityImage = z.record(z.string(), z.unknown()).nullish();

const homePages = defineLiveCollection({
  loader: homePageLoader(),
  schema: z.object({
    locale,
    title: z.string(),
    introduction: z.string().nullish(),
    content: portableText.nullish(),
    seo: z.unknown().nullish(),
  }),
});

const pages = defineLiveCollection({
  loader: pagesLoader(),
  schema: z.object({
    locale,
    title: z.string(),
    slug: z.string().nullish(),
    localizedSlugs: localizedSlugs.optional(),
    isHomePage: z.boolean().optional(),
    introduction: z.string().nullish(),
    featuredImage: sanityImage,
    parent: z
      .object({
        _id: z.string(),
        title: z.string(),
        slug: z.string().nullish(),
      })
      .nullish(),
    content: portableText.nullish(),
    seo: z.unknown().nullish(),
  }),
});

const news = defineLiveCollection({
  loader: newsLoader(),
  schema: z.object({
    locale,
    title: z.string(),
    slug: z.string().nullish(),
    localizedSlugs: localizedSlugs.optional(),
    publishedAt: z.string(),
    excerpt: z.string().nullish(),
    mainImage: sanityImage,
    content: portableText.nullish(),
    seo: z.unknown().nullish(),
  }),
});

const calendarEvent = z.object({
  calendarFeed: z.string(),
  title: z.string(),
  originalTitle: z.string().optional(),
  color: z.enum(colorKeys).optional(),
  description: z.string().optional(),
  location: z.string().optional(),
  url: z.string().optional(),
  start: z.object({
    date: z.string().optional(),
    dateTime: z.string().optional(),
    timeZone: z.string().optional(),
  }),
  end: z.object({
    date: z.string().optional(),
    dateTime: z.string().optional(),
    timeZone: z.string().optional(),
  }),
  allDay: z.boolean(),
  updated: z.string().optional(),
});

const calendarEvents = defineLiveCollection({
  loader: calendarEventsLoader({ getFeeds: getCalendarFeeds }),
  schema: calendarEvent,
});

const fientaEvent = z.object({
  title: z.string(),
  startsAt: z.string(),
  eventStatus: z.literal("scheduled"),
  public: z.literal(true),
  published: z.literal(true),
  url: z.string().url(),
  ticketsAvailable: z
    .union([z.number().int().positive(), z.enum(["many", "saleEnded", "soldOut"])])
    .optional(),
  categories: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      color: z.enum(colorKeys),
    }),
  ),
});

const fientaEvents = defineLiveCollection({
  loader: fientaEventsLoader({ apiKey: FIENTA_API_KEY }),
  schema: fientaEvent,
});

export const collections = { homePages, pages, news, calendarEvents, fientaEvents };
