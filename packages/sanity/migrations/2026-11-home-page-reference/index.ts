import { at, createIfNotExists, defineMigration, patch, setIfMissing } from "sanity/migrate";

const replacementPageId = "homepage-page";

export default defineMigration({
  title: "Replace the homepage singleton with a referenced page",
  documentTypes: ["homePage"],
  filter: '_id == "homePage"',
  migrate: {
    document(document) {
      return [
        createIfNotExists({
          _id: replacementPageId,
          _type: "page",
          title: document.title,
          slug: {
            _type: "localeSlug",
            sv: { _type: "slug", current: "hem" },
          },
          introduction: document.introduction,
          content: document.content,
          seo: document.seo,
        }),
        patch(
          "siteSettings",
          at(
            "homePage",
            setIfMissing({
              _type: "reference",
              _ref: replacementPageId,
            }),
          ),
        ),
      ];
    },
  },
});
