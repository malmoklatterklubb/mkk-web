import { CalendarIcon } from "@sanity/icons";
import { calendarColorKeys } from "@mkk-web/shared";
import { defineField, defineType } from "sanity";
import { getLocalizedValue } from "../lib/localization";

export const calendarFeed = defineType({
  name: "calendarFeed",
  title: "Calendar feed",
  type: "document",
  icon: CalendarIcon,
  fields: [
    defineField({
      name: "title",
      description: "Used in Studio only.",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "feedUrl",
      title: "Public iCalendar URL",
      description: "Use a public ICS URL. Do not paste a private calendar address.",
      type: "url",
      validation: (rule) => rule.required().uri({ scheme: ["https"] }),
    }),
    defineField({
      name: "color",
      title: "Event color",
      description: "Used to distinguish events from this feed on the website.",
      type: "string",
      options: {
        list: calendarColorKeys.map((value) => ({
          title: value.charAt(0).toUpperCase() + value.slice(1),
          value,
        })),
        layout: "radio",
      },
      initialValue: "blue",
    }),
    defineField({
      name: "displayTitle",
      title: "Event title override",
      description: "When set, every event from this feed uses this title instead of its ICS title.",
      type: "internationalizedArrayString",
    }),
  ],
  preview: {
    select: {
      title: "title",
      subtitle: "feedUrl",
    },
    prepare({ title, subtitle }) {
      return {
        title: getLocalizedValue(title) ?? title ?? "Untitled calendar feed",
        subtitle,
      };
    },
  },
});
