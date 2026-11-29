import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { committeesLoader, rolesLoader, siteSettingsLoader } from "./lib/content/sanity";

const locale = z.enum(["sv", "en"]);
const linkedPage = z.object({
  _id: z.string(),
  title: z.string(),
  slug: z.string().nullish(),
});

const siteSettings = defineCollection({
  loader: siteSettingsLoader(),
  schema: z.object({
    locale,
    siteTitle: z.string(),
    siteDescription: z.string().nullish(),
    homePage: linkedPage.nullish(),
    contactInfo: z
      .object({
        email: z.string().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
      })
      .nullish(),
    navigation: z
      .array(
        z.object({
          _key: z.string(),
          page: linkedPage.nullable(),
          children: z.array(z.object({ _key: z.string(), page: linkedPage.nullable() })).optional(),
        }),
      )
      .nullish(),
    footerLinkGroups: z
      .array(
        z.object({
          _key: z.string(),
          title: z.string(),
          links: z.array(z.object({ _key: z.string(), page: linkedPage.nullable() })).optional(),
        }),
      )
      .nullish(),
  }),
});

const roles = defineCollection({
  loader: rolesLoader(),
  schema: z.object({
    locale,
    title: z.string(),
    description: z.string().nullish(),
    recruiting: z.boolean().nullish(),
    sortOrder: z.number().nullish(),
    section: z
      .object({
        _id: z.string(),
        title: z.string(),
        slug: z.string().nullish(),
      })
      .nullable(),
  }),
});

const committees = defineCollection({
  loader: committeesLoader(),
  schema: z.object({
    locale,
    title: z.string(),
    slug: z.string().nullish(),
    description: z.unknown().nullish(),
    recruitmentInfo: z.unknown().nullish(),
  }),
});

export const collections = { siteSettings, roles, committees };
