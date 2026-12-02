import { at, defineMigration, setIfMissing } from "sanity/migrate";

type LegacyDocument = {
  _type?: string;
  body?: unknown;
};

export default defineMigration({
  title: "Move editorial content to the revised architecture",
  documentTypes: ["page", "post"],
  migrate: {
    document(document) {
      const legacy = document as LegacyDocument;
      const patches = [];

      if ((legacy._type === "page" || legacy._type === "post") && legacy.body !== undefined) {
        patches.push(at("content", setIfMissing(legacy.body)));
      }
      return patches;
    },
  },
});
