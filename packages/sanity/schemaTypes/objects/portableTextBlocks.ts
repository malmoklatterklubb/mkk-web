import { colorShadeKeys, colorTitle, isColorShadeKey } from "@mkk-web/shared";
import { defineArrayMember, defineField, defineType } from "sanity";
import { LinkIcon, PlayIcon } from "@sanity/icons";

function validateImageAlt(value: unknown, parent: unknown) {
  const hasAsset =
    typeof parent === "object" && parent !== null && "asset" in parent && Boolean(parent.asset);

  return (
    !hasAsset ||
    (typeof value === "string" && value.trim()) ||
    "Add alternative text for this image."
  );
}

function labelField(name: string, title: string) {
  return defineField({
    name,
    title,
    type: "string",
    description: "Leave blank to use the default text for this language.",
  });
}

export const contentLink = defineType({
  name: "contentLink",
  title: "Link",
  type: "object",
  icon: LinkIcon,
  fields: [
    defineField({
      name: "label",
      title: "Label",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "destination",
      title: "Destination",
      type: "reference",
      to: [{ type: "page" }, { type: "section" }],
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: {
      title: "label",
    },
    prepare({ title }) {
      return { title: title ?? "Untitled link" };
    },
  },
});

export const buttonLink = defineType({
  name: "buttonLink",
  title: "Button link",
  type: "object",
  icon: LinkIcon,
  fields: [
    defineField({
      name: "label",
      title: "Label",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "destination",
      title: "Destination",
      type: "reference",
      to: [{ type: "page" }, { type: "section" }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "type",
      title: "Type",
      type: "string",
      options: {
        list: [
          { title: "Default", value: "default" },
          { title: "Primary", value: "primary" },
        ],
        layout: "radio",
      },
      initialValue: "default",
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: {
      title: "label",
      type: "type",
    },
    prepare({ title, type }) {
      return {
        title: title ?? "Untitled button",
        subtitle: type === "primary" ? "Primary" : "Default",
      };
    },
  },
});

export const cta = defineType({
  name: "cta",
  title: "CTA",
  type: "object",
  fields: [
    defineField({
      name: "heading",
      title: "Heading",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "headingLevel",
      title: "Heading level",
      type: "string",
      options: {
        list: [
          { title: "Heading 2", value: "h2" },
          { title: "Heading 3", value: "h3" },
        ],
        layout: "radio",
      },
      initialValue: "h2",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "content",
      title: "Content",
      type: "text",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "links",
      title: "Links",
      type: "array",
      of: [defineArrayMember({ type: "buttonLink" })],
      validation: (rule) => rule.min(1).required(),
    }),
    defineField({
      name: "background",
      title: "Background",
      type: "string",
      options: {
        list: colorShadeKeys(3).map((value) => ({
          title: colorTitle(value),
          value,
        })),
        layout: "radio",
      },
      initialValue: "yellow-3",
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: {
      title: "heading",
      background: "background",
    },
    prepare({ title, background }) {
      return {
        title: title ?? "Untitled CTA",
        subtitle: isColorShadeKey(background, 3) ? `CTA: ${colorTitle(background)}` : "CTA",
      };
    },
  },
});

export const mediaBlock = defineType({
  name: "mediaBlock",
  title: "Media block",
  type: "object",
  fields: [
    defineField({
      name: "media",
      title: "Media",
      type: "array",
      of: [
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
          fields: [
            defineField({
              name: "alt",
              title: "Alternative text",
              type: "string",
              validation: (rule) =>
                rule.custom((value, context) => validateImageAlt(value, context.parent)).warning(),
            }),
          ],
        }),
        defineArrayMember({
          type: "file",
          title: "Video",
          options: { accept: "video/*" },
        }),
      ],
      validation: (rule) => rule.min(1).max(1).required(),
    }),
    defineField({
      name: "heading",
      title: "Heading",
      type: "string",
    }),
    defineField({
      name: "headingLevel",
      title: "Heading level",
      type: "string",
      options: {
        list: [
          { title: "Heading 2", value: "h2" },
          { title: "Heading 3", value: "h3" },
        ],
        layout: "radio",
      },
      initialValue: "h2",
    }),
    defineField({
      name: "content",
      title: "Content",
      type: "text",
    }),
    defineField({
      name: "links",
      title: "Links",
      type: "array",
      of: [defineArrayMember({ type: "contentLink" })],
    }),
  ],
  preview: {
    select: {
      title: "heading",
      media: "media.0",
    },
    prepare({ title, media }) {
      return {
        title: title ?? "Media block",
        subtitle: "Media block",
        media,
      };
    },
  },
});

export const newsList = defineType({
  name: "newsList",
  title: "News list",
  type: "object",
  fields: [
    defineField({
      name: "postCount",
      title: "Number of posts",
      description: "Set to 0 to display all posts, newest first.",
      type: "number",
      initialValue: 0,
      validation: (rule) => rule.integer().min(0),
    }),
  ],
  preview: {
    select: {
      postCount: "postCount",
    },
    prepare({ postCount }) {
      return {
        title: "News list",
        subtitle: postCount === 0 ? "All posts" : `${postCount ?? 0} posts`,
      };
    },
  },
});

export const buttonGroup = defineType({
  name: "buttonGroup",
  title: "Button group",
  type: "object",
  fields: [
    defineField({
      name: "buttons",
      title: "Buttons",
      type: "array",
      of: [defineArrayMember({ type: "buttonLink" })],
      validation: (rule) => rule.min(1).required(),
    }),
  ],
  preview: {
    select: {
      buttons: "buttons",
    },
    prepare({ buttons }) {
      const count = Array.isArray(buttons) ? buttons.length : 0;

      return {
        title: "Button group",
        subtitle: `${count} button${count === 1 ? "" : "s"}`,
      };
    },
  },
});

export const todayBlock = defineType({
  name: "todayBlock",
  title: "Today block",
  type: "object",
  fields: [
    defineField({
      name: "title",
      type: "string",
    }),
    defineField({
      name: "description",
      type: "text",
    }),
    defineField({
      name: "calendarFeeds",
      title: "Calendar feeds",
      type: "array",
      of: [defineArrayMember({ type: "reference", to: [{ type: "calendarFeed" }] })],
      validation: (rule) => rule.min(1).required(),
    }),
    defineField({
      name: "buttons",
      title: "Buttons",
      type: "array",
      of: [defineArrayMember({ type: "buttonLink" })],
    }),
    defineField({
      name: "labels",
      title: "Texts",
      type: "object",
      fields: [
        labelField("heading", "Block heading"),
        labelField("allDay", "All-day label"),
        labelField("empty", "No events message"),
        labelField("failed", "Loading error message"),
        labelField("loading", "Loading message"),
      ],
    }),
  ],
});

export const calendarBlock = defineType({
  name: "calendarBlock",
  title: "Calendar block",
  type: "object",
  fields: [
    defineField({
      name: "internal",
      type: "string",
      hidden: true,
      readOnly: true,
    }),
  ],
});

export const eventsList = defineType({
  name: "eventsList",
  title: "Events list",
  type: "object",
  fields: [
    defineField({
      name: "title",
      type: "string",
      description: "Leave blank to use the default text for this language.",
    }),
    defineField({
      name: "description",
      type: "text",
      description: "Leave blank to use the default text for this language.",
    }),
    defineField({
      name: "categories",
      type: "array",
      of: [defineArrayMember({ type: "reference", to: [{ type: "eventCategory" }] })],
      validation: (rule) => rule.min(1).required().unique(),
    }),
    labelField("empty", "No events message"),
  ],
  preview: {
    select: {
      title: "title",
      categories: "categories",
    },
    prepare({ title, categories }) {
      const count = Array.isArray(categories) ? categories.length : 0;

      return {
        title: title ?? "Events list",
        subtitle: `${count} categor${count === 1 ? "y" : "ies"}`,
      };
    },
  },
});

function validateYouTubeUrl(value: unknown) {
  if (typeof value !== "string") return "Add a YouTube URL.";

  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    const [, pathSegment, pathId] = url.pathname.split("/");
    const id =
      hostname === "youtu.be"
        ? pathSegment
        : hostname === "youtube.com" || hostname.endsWith(".youtube.com")
          ? pathSegment === "watch"
            ? (url.searchParams.get("v") ?? undefined)
            : pathId
          : undefined;

    return id && /^[\w-]{11}$/.test(id) ? true : "Enter a valid YouTube video URL.";
  } catch {
    return "Enter a valid YouTube URL.";
  }
}

export const youtubeVideo = defineType({
  name: "youtubeVideo",
  title: "YouTube video",
  type: "object",
  icon: PlayIcon,
  fields: [
    defineField({
      name: "url",
      title: "YouTube URL",
      type: "url",
      validation: (rule) => rule.required().custom(validateYouTubeUrl),
    }),
    defineField({
      name: "title",
      title: "Video title",
      description: "Used as the video player's accessible label.",
      type: "string",
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: { title: "title", subtitle: "url" },
    prepare({ title, subtitle }) {
      return { title: title ?? "YouTube video", subtitle };
    },
  },
});

export const accordion = defineType({
  name: "accordion",
  title: "Accordion",
  type: "object",
  fields: [
    defineField({
      name: "items",
      title: "Items",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "accordionItem",
          fields: [
            defineField({
              name: "title",
              title: "Title",
              type: "string",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "content",
              title: "Content",
              type: "array",
              of: [
                defineArrayMember({
                  type: "block",
                  styles: [
                    { title: "Normal", value: "normal" },
                    { title: "Heading 2", value: "h2" },
                    { title: "Heading 3", value: "h3" },
                    { title: "Heading 4", value: "h4" },
                  ],
                  marks: {
                    decorators: [
                      { title: "Strong", value: "strong" },
                      { title: "Emphasis", value: "em" },
                    ],
                    annotations: [
                      defineArrayMember({
                        name: "link",
                        type: "object",
                        title: "Link",
                        fields: [
                          defineField({
                            name: "linkType",
                            title: "Link type",
                            type: "string",
                            options: {
                              list: [
                                { title: "Internal", value: "internal" },
                                { title: "External", value: "external" },
                              ],
                              layout: "radio",
                            },
                            initialValue: "internal",
                          }),
                          defineField({
                            name: "internalLink",
                            title: "Internal link",
                            type: "reference",
                            to: [{ type: "page" }, { type: "post" }, { type: "section" }],
                            hidden: ({ parent }) => parent?.linkType !== "internal",
                          }),
                          defineField({
                            name: "externalUrl",
                            title: "External URL",
                            type: "url",
                            hidden: ({ parent }) => parent?.linkType !== "external",
                            validation: (rule) => rule.uri({ scheme: ["http", "https"] }),
                          }),
                        ],
                      }),
                    ],
                  },
                }),
              ],
              validation: (rule) => rule.min(1).required(),
            }),
          ],
          preview: {
            select: { title: "title" },
          },
        }),
      ],
      validation: (rule) => rule.min(1).required(),
    }),
  ],
  preview: {
    prepare: () => ({ title: "Accordion" }),
  },
});

export const table = defineType({
  type: "object",
  name: "table",
  fields: [
    defineField({ type: "number", name: "headerRows" }),
    defineField({
      type: "array",
      name: "rows",
      of: [
        defineArrayMember({
          type: "object",
          name: "row",
          fields: [
            defineField({
              type: "array",
              name: "cells",
              of: [
                defineArrayMember({
                  type: "object",
                  name: "cell",
                  fields: [
                    defineField({
                      type: "array",
                      name: "value",
                      of: [defineArrayMember({ type: "block" })],
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ],
});
