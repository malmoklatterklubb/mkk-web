import { TagIcon } from "@sanity/icons";
import { calendarColorKeys } from "@mkk-web/shared";
import { defineArrayMember, defineField, defineType } from "sanity";
import { getLocalizedValue, hasLocalizedValue } from "../lib/localization";

export const eventCategory = defineType({
  name: "eventCategory",
  title: "Event category",
  type: "document",
  icon: TagIcon,
  fields: [
    defineField({
      name: "title",
      type: "internationalizedArrayString",
      validation: (rule) =>
        rule.custom((value) => Boolean(hasLocalizedValue(value)) || "A Swedish title is required."),
    }),
    defineField({
      name: "searchStrings",
      title: "Title search strings",
      description: "Matches Fienta event titles case-insensitively. Add one or more strings.",
      type: "array",
      of: [defineArrayMember({ type: "string", validation: (rule) => rule.required() })],
      validation: (rule) => rule.min(1).required().unique(),
    }),
    defineField({
      name: "color",
      type: "string",
      options: {
        list: calendarColorKeys.map((value) => ({
          title: value.charAt(0).toUpperCase() + value.slice(1),
          value,
        })),
        layout: "radio",
      },
      initialValue: "blue",
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: {
      title: "title",
      subtitle: "searchStrings.0",
    },
    prepare({ title, subtitle }) {
      return {
        title: getLocalizedValue(title) ?? "Untitled event category",
        subtitle,
      };
    },
  },
});
