import { defineConfig, envField, fontProviders } from "astro/config";
import { cacheCloudflare } from "@astrojs/cloudflare/cache";
import sanity from "@sanity/astro";
import cloudflare from "@astrojs/cloudflare";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { loadEnv } from "vite";

const { SANITY_DATASET = "production", SANITY_TOKEN } = loadEnv(
  process.env.NODE_ENV ?? "development",
  process.cwd(),
  "",
);

// https://astro.build/config
export default defineConfig({
  site: "https://malmoklatterklubb.se",
  output: "server",

  integrations: [
    sanity({
      projectId: "dajcvves",
      dataset: SANITY_DATASET,
      apiVersion: "2026-03-22",
      useCdn: false,
      ...(SANITY_TOKEN ? { token: SANITY_TOKEN } : {}),
    }),
    mdx(),
    sitemap({
      filter: (page) => !page.includes("/partials/"),
    }),
  ],

  adapter: cloudflare({
    imageService: "passthrough",
  }),

  cache: {
    provider: cacheCloudflare(),
  },

  image: {
    domains: ["cdn.sanity.io"],
  },

  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: "Manrope",
      cssVariable: "--font-manrope",
      styles: ["normal"],
      weights: [500, 800],
    },
    {
      provider: fontProviders.fontsource(),
      name: "Inter",
      cssVariable: "--font-inter",
      styles: ["normal"],
      weights: [500],
    },
  ],

  env: {
    schema: {
      ENABLE_WEGLOT: envField.boolean({
        context: "server",
        access: "public",
        default: false,
      }),
      WEGLOT_API_KEY: envField.string({
        context: "server",
        access: "public",
        default: "",
      }),
      ENABLE_POSTHOG: envField.boolean({
        context: "client",
        access: "public",
        default: true,
      }),
      POSTHOG_PROJECT_API_KEY: envField.string({
        context: "client",
        access: "public",
        default: "", // dev API key is the default
      }),
      FIENTA_API_KEY: envField.string({
        context: "server",
        access: "secret",
        optional: false,
      }),
    },
  },
});
