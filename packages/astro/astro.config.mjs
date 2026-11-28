/* eslint-disable no-undef */
import { defineConfig, envField } from "astro/config";
import sanity from "@sanity/astro";
import dotenv from "dotenv";
import netlify from "@astrojs/netlify";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";

// Load environment variables from local .env file into process.env
dotenv.config();

// These variables are needed before Astro is initialized and sets up the runtime
// environment variables so we need to access them directly from process.env
const { SANITY_DATASET = "production", SANITY_TOKEN } = process.env;

// Throw if no sanity token is found
if (!SANITY_TOKEN) {
  throw new Error("SANITY_TOKEN is not set in the environment variables");
}

// https://astro.build/config
export default defineConfig({
  site: "https://malmoklatterklubb.se",

  integrations: [
    sanity({
      projectId: "dajcvves",
      dataset: SANITY_DATASET,
      apiVersion: "2026-03-22",
      useCdn: false,
      token: SANITY_TOKEN,
    }),
    mdx(),
    sitemap({
      filter: (page) => !page.includes("/partials/"),
    }),
  ],

  adapter: netlify(),

  image: {
    domains: ["cdn.sanity.io"],
  },

  server: {
    allowedHosts: [
      "mkk-staging.netlify.app",
      "devserver-main--mkk-astro.netlify.app",
    ],
  },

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
    },
  },
});
