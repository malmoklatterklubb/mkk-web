import { defineField, defineType } from "sanity";
import { DocumentIcon } from "@sanity/icons";
import {
  getLocalizedValue,
  hasLocalizedValue,
  validateLocalizedImageAlt,
} from "../lib/localization";
import { validatePageParent } from "../lib/pageHierarchy";

type ContentEntry = Record<string, unknown>;

function isRecord(value: unknown): value is ContentEntry {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function localeOf(value: ContentEntry) {
  return value.language === "sv" || value._key === "sv"
    ? "sv"
    : value.language === "en" || value._key === "en"
      ? "en"
      : undefined;
}

function hasSingleLeadingH1(value: unknown) {
  if (!Array.isArray(value) || value.length === 0) return false;

  const blocks = value.filter(isRecord);
  return (
    blocks[0]?._type === "block" &&
    blocks[0].style === "h1" &&
    blocks.filter((block) => block._type === "block" && block.style === "h1").length === 1
  );
}

export function validatePageContent(value: unknown) {
  if (!Array.isArray(value)) return "Add content beginning with a Heading 1.";

  const contentByLocale = value
    .filter(isRecord)
    .map((entry) => ({ locale: localeOf(entry), value: entry.value }))
    .filter((entry) => entry.locale && Array.isArray(entry.value) && entry.value.length > 0);
  const swedishContent = contentByLocale.find((entry) => entry.locale === "sv");

  if (!swedishContent || !hasSingleLeadingH1(swedishContent.value)) {
    return "Swedish content must begin with exactly one Heading 1.";
  }

  return contentByLocale.every((entry) => hasSingleLeadingH1(entry.value))
    ? true
    : "Each language with content must begin with exactly one Heading 1.";
}

export const page = defineType({
  name: "page",
  title: "Page",
  type: "document",
  icon: DocumentIcon,
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "internationalizedArrayString",
      validation: (rule) =>
        rule.custom((value) => Boolean(hasLocalizedValue(value)) || "A Swedish title is required."),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "localeSlug",
    }),
    defineField({
      name: "parent",
      title: "Parent page",
      description: "Nest this page under another page. Leave empty for a top-level page.",
      type: "reference",
      to: [{ type: "page" }],
      options: {
        filter: ({ document }) => {
          const id = document?._id?.replace(/^drafts\./, "");

          return {
            filter: id
              ? '!(_id in path("drafts.**")) && _id != $id'
              : '!(_id in path("drafts.**"))',
            params: id ? { id } : {},
          };
        },
      },
      validation: (rule) => rule.custom((value, context) => validatePageParent(value, context)),
    }),
    defineField({
      name: "featuredImage",
      title: "Featured image",
      type: "image",
      options: { hotspot: true },
      fields: [
        defineField({
          name: "alt",
          title: "Alternative text",
          type: "internationalizedArrayString",
          validation: (rule) =>
            rule
              .custom((value, context) => validateLocalizedImageAlt(value, context.parent))
              .warning(),
        }),
      ],
    }),
    defineField({
      name: "content",
      title: "Content",
      type: "internationalizedArrayPortableText",
      validation: (rule) => rule.required().custom(validatePageContent),
    }),
    defineField({
      name: "seo",
      title: "SEO",
      type: "seo",
    }),
  ],
  preview: {
    select: {
      title: "title",
      slug: "slug.sv.current",
      parentTitle: "parent.title",
    },
    prepare({ title, slug, parentTitle }) {
      const pageTitle = getLocalizedValue(title) ?? "Untitled page";
      const parent = getLocalizedValue(parentTitle);

      console.log(JSON.stringify(parentTitle, null, 2));

      return {
        title: parent ? `${parent} / ${pageTitle}` : pageTitle,
        subtitle: slug ? `/${slug}` : "No slug",
      };
    },
  },
});
