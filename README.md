# RentFlow

Vehicle rental management system. This repository is the TypeScript monorepo foundation for the API, the admin back office, and the client mobile app.

The API in `apps/api` is the source of truth for vehicles, reservations, customers, and signed contracts.

## Structure

```
apps/api       Node.js + Fastify REST API
apps/web       React + Vite admin back office
apps/mobile    React Native + Expo client app
packages/shared    Shared types, contracts, and constants
packages/database  Drizzle ORM, SQLite schema, and migrations
packages/config    Shared TypeScript configuration
```

`apps/api` may depend on `@rentflow/shared` and `@rentflow/database`.
`apps/web` and `apps/mobile` may depend on `@rentflow/shared`.
`packages/shared` and `packages/database` do not depend on application code.

## Prerequisites

- Node.js 24 (pinned in `mise.toml`; Node 22 or newer also works)
- pnpm 10.34.9
- [mise](https://mise.jdx.dev/) is the intended way to install those tools

```sh
mise install
```

## Install

```sh
pnpm install
```

## Commands

Run these from the repository root.

- `pnpm dev` starts the API, web app, and Expo dev server
- `pnpm build` builds packages and applications
- `pnpm lint` lints the workspace
- `pnpm test` runs Vitest
- `pnpm test:watch` runs Vitest in watch mode
- `pnpm typecheck` typechecks the workspace
- `pnpm format` formats with Prettier
- `pnpm format:check` checks formatting
- `pnpm db:migrate` applies SQLite migrations
- `pnpm db:seed` creates the dev admin and sample vehicles

Start one application through Turborepo so its package dependencies build first:

```sh
pnpm dev --filter=@rentflow/api
pnpm dev --filter=@rentflow/web
pnpm dev --filter=@rentflow/mobile
```

Run a single package script with pnpm filtering:

```sh
pnpm --filter @rentflow/api test
pnpm --filter @rentflow/shared build
```

## Applications

- API: http://localhost:3001/health
- API docs: http://localhost:3001/docs
- Web: http://localhost:5173
- Mobile: Expo dev server on port 8081

Copy `apps/api/.env.example` to `apps/api/.env` before running the API outside Docker. Money values are integer USD cents. Reservation length is the number of UTC calendar days from `startDate` until `endDate`.

`pnpm db:seed` creates `admin@rentflow.local` / `Admin123!` plus sample vehicles. Docker Compose stores the SQLite database and uploaded contract files in the `rentflow-data` volume and seeds on startup.

Environment templates live in each app as `.env.example`. Do not commit real `.env` files.

## Packages

- `@rentflow/shared` holds the domain types, reservation date rules, and cost calculation used by the API, web app, and mobile app.
- `@rentflow/database` holds the Drizzle schema, SQLite client, and migrations.
- `@rentflow/config` publishes the shared TypeScript presets. Application code extends those presets instead of copying compiler options.
