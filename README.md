# mkk-web

pnpm workspace for Malmö Klätterklubb's website and content tooling.

## Packages

| Package                                        | Purpose                                              |
| ---------------------------------------------- | ---------------------------------------------------- |
| [`@mkk-web/astro`](packages/astro)             | The public Astro website.                            |
| [`@mkk-web/sanity`](packages/sanity)           | The Sanity Studio, content schemas, and migrations.  |
| [`@mkk-web/structurizr`](packages/structurizr) | Local Structurizr service and C4 architecture model. |

## Architecture

MKK uses a headless, serverless architecture: Astro runs on Cloudflare Workers, Sanity provides content APIs and the editorial Studio, and external services are integrated over their APIs. Headful sub-UIs, such as Fienta for event booking and administration, provide specialised workflows where a dedicated service is the better user experience.

### System Context

![MKK system context](packages/structurizr/images/SystemContext-dark.png)

### Containers

![MKK container architecture](packages/structurizr/images/Containers-dark.png)

## Development

Install dependencies with `pnpm install`.

| Command                                  | Purpose                                                         |
| ---------------------------------------- | --------------------------------------------------------------- |
| `pnpm dev`                               | Start the Astro frontend and Sanity Studio together.            |
| `pnpm dev:frontend`                      | Start only the Astro frontend.                                  |
| `pnpm dev:backend`                       | Start only the Sanity Studio.                                   |
| `pnpm --filter @mkk-web/structurizr dev` | Start the local Structurizr editor at `http://localhost:8080/`. |
| `pnpm lint`                              | Lint the workspace with Oxlint.                                 |
| `pnpm format`                            | Format the workspace with Oxfmt.                                |
| `pnpm format:check`                      | Check workspace formatting without writing files.               |

## Deployment

GitHub Actions runs CI for pull requests to `main`. Changes merged into `main` deploy `@mkk-web/astro` to Cloudflare Workers and `@mkk-web/sanity` to Sanity Studio when their respective package paths change.

The production smoke test runs daily against `PRODUCTION_SMOKE_BASE_URL`. It sends failures to the `GOOGLE_CHAT_SMOKE_WEBHOOK_URL` GitHub Actions secret.

Configure these GitHub Actions secrets before merging deployment changes:

| Secret                  | Purpose                                              |
| ----------------------- | ---------------------------------------------------- |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account that owns the `mkk-astro` Worker. |
| `CLOUDFLARE_API_TOKEN`  | Cloudflare Workers deployment token.                 |
| `SANITY_DEPLOY_TOKEN`   | Sanity Studio deployment token.                      |
