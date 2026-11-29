# mkk-sanity

Sanity Studio for [Malmö Klätterklubb](https://malmoklatterklubb.se).

The studio is hosted at [mkk.sanity.studio](https://mkk.sanity.studio) and manages content for the Astro frontend in `../astro`.

---

## Documentation

| Document                          | Description                                                     |
| --------------------------------- | --------------------------------------------------------------- |
| [Content model](docs/querying.md) | Studio content types, localization queries, and migration notes |

---

## Prerequisites

- [Node.js](https://nodejs.org/) `v24.18.0` (see the workspace `.node-version`)
- A Sanity account with access to project `dajcvves`

---

## Getting started

Install dependencies:

```sh
pnpm install
```

Start the development server:

```sh
pnpm dev:backend
```

The studio will be available at `http://localhost:3333`.

---

## Available scripts

| Script                                             | Description                                         |
| -------------------------------------------------- | --------------------------------------------------- |
| `pnpm dev:backend`                                 | Start the local development server                  |
| `pnpm --filter @mkk-web/sanity build`              | Build the studio for production                     |
| `pnpm --filter @mkk-web/sanity run deploy`         | Deploy the studio to Sanity's hosted infrastructure |
| `pnpm --filter @mkk-web/sanity run deploy-graphql` | Deploy the GraphQL API                              |

---

## Schemas

Content types are defined in `schemaTypes/`:

| Schema         | Description                                        |
| -------------- | -------------------------------------------------- |
| `page`         | Generic content pages                              |
| `post`         | News articles                                      |
| `person`       | People involved in the club                        |
| `section`      | Club sections, such as courses or IT               |
| `role`         | Reusable roles, optionally belonging to a section  |
| `homePage`     | Legacy homepage document retained during migration |
| `siteSettings` | Shared site configuration singleton                |

Events are managed in Fienta and are intentionally not part of this Studio.

## Content migrations

Field migrations live in [`migrations/`](migrations/). Always run them in dry-run mode first:

```sh
pnpm --filter @mkk-web/sanity exec sanity migrations run 2026-04-content-architecture
```

See [`migrations/README.md`](migrations/README.md) for the required manual steps when changing document types, and [`migrations/field-localization.md`](migrations/field-localization.md) before running the field-localization migration.

The Sanity 6 upgrade also requires the `sanity-plugin-internationalized-array` v5 data migration described in [`migrations/field-localization.md`](migrations/field-localization.md). Run it only after creating and verifying a production backup.

---
