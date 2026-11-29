import { defineConfig } from "sanity";
import { languageFilter } from "@sanity/language-filter";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import {
  internationalizedArray,
  internationalizedArrayLanguageFilter,
} from "sanity-plugin-internationalized-array";
import { schemaTypes } from "./schemaTypes";
import { localizedDocumentTypes, supportedLanguages } from "./schemaTypes/lib/localization";
import { structure } from "./structure";

// https://www.sanity.io/guides/singleton-document
// Actions available on singleton documents
const singletonActions = new Set(["publish", "discardChanges", "restore"]);

// Keep the legacy homepage out of create menus until its replacement is migrated.
const singletonTypes = new Set(["homePage", "siteSettings"]);

export default defineConfig({
  name: "default",
  title: "Malmö Klätterklubb",

  projectId: "dajcvves",
  dataset: "production",

  form: {
    components: {
      portableText: {
        plugins: (props) => {
          return props.renderDefault({
            ...props,
            plugins: {
              ...props.plugins,
              table: {
                enabled: true,
              },
            },
          });
        },
      },
    },
  },

  plugins: [
    internationalizedArray({
      languages: supportedLanguages,
      defaultLanguages: ["sv"],
      fieldTypes: ["string", "text", "portableText"],
      buttonLocations: ["field"],
      buttonAddAll: false,
      languageDisplay: "titleOnly",
    }),
    languageFilter({
      supportedLanguages,
      defaultLanguages: ["sv"],
      documentTypes: localizedDocumentTypes,
      filterField: (enclosingType, member, selectedLanguageIds, parentValue) => {
        if (enclosingType.name.startsWith("internationalizedArray")) {
          return internationalizedArrayLanguageFilter(
            enclosingType,
            member,
            selectedLanguageIds,
            parentValue,
            supportedLanguages,
          );
        }

        // Slugs are a compound field and must keep both route controls visible.
        if (enclosingType.name === "localeSlug") return true;

        if (enclosingType.jsonType === "object" && enclosingType.name.startsWith("locale")) {
          return selectedLanguageIds.includes(member.name);
        }

        return true;
      },
    }),
    structureTool({
      structure,
    }),
    visionTool(),
  ],

  schema: {
    types: schemaTypes,

    // Remove singleton types from the global "New document" menu
    templates: (templates) => templates.filter(({ schemaType }) => !singletonTypes.has(schemaType)),
  },

  document: {
    // Strip out "duplicate" and "delete" for singleton documents
    actions: (input, context) =>
      singletonTypes.has(context.schemaType)
        ? input.filter(({ action }) => action && singletonActions.has(action))
        : input,
  },
});
