import { defineLiveCollection } from "astro:content";
import { z } from "astro/zod";
import { icalLoader } from "./lib/content/ical";
import { homePageLoader, newsLoader, pagesLoader } from "./lib/content/sanity";

const locale = z.enum(["sv", "en"]);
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
    publishedAt: z.string(),
    excerpt: z.string().nullish(),
    mainImage: sanityImage,
    content: portableText.nullish(),
    seo: z.unknown().nullish(),
  }),
});

const calendarEvent = z.object({
  calendar: z.enum(["booking", "opening-hours"]),
  title: z.string(),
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

const openingHours = defineLiveCollection({
  loader: icalLoader({
    calendar: "opening-hours",
    url: "https://calendar.google.com/calendar/ical/c_6e896d7146e15378bd6f5c699169cd569b13a5bf631c677568293d503d34cd31%40group.calendar.google.com/public/basic.ics",
  }),
  schema: calendarEvent,
});

const bookings = defineLiveCollection({
  loader: icalLoader({
    calendar: "booking",
    url: "https://calendar.google.com/calendar/ical/bokning%40malmoklatterklubb.se/public/basic.ics",
  }),
  schema: calendarEvent,
});

export const collections = { homePages, pages, news, openingHours, bookings };
