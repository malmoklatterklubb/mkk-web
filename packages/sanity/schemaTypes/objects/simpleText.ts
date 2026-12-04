import { defineArrayMember, defineField, defineType } from "sanity";

export function simpleTextLinkAnnotation() {
  return defineArrayMember({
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
  });
}

export const simpleText = defineType({
  name: "simpleText",
  title: "Simple text",
  type: "array",
  of: [
    defineArrayMember({
      type: "block",
      styles: [{ title: "Normal", value: "normal" }],
      marks: {
        decorators: [
          { title: "Strong", value: "strong" },
          { title: "Emphasis", value: "em" },
        ],
        annotations: [simpleTextLinkAnnotation()],
      },
    }),
  ],
});
