# mkk-web

pnpm workspace for Malmö Klätterklubb's website and content tooling.

## Packages

| Package | Purpose |
| --- | --- |
| [`@mkk-web/astro`](packages/astro) | The public Astro website. |
| [`@mkk-web/sanity`](packages/sanity) | The Sanity Studio, content schemas, and migrations. |
| [`@mkk-web/structurizr`](packages/structurizr) | Local Structurizr service and C4 architecture model. |

## Development

Install dependencies with `pnpm install`.

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the Astro frontend and Sanity Studio together. |
| `pnpm dev:frontend` | Start only the Astro frontend. |
| `pnpm dev:backend` | Start only the Sanity Studio. |
| `pnpm --filter @mkk-web/structurizr dev` | Start the local Structurizr editor at `http://localhost:8080/`. |
