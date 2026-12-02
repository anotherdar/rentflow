# RentFlow

Vehicle rental management system. This repository is the TypeScript monorepo foundation for the API, the admin back office, and the client mobile app.

Business features are not implemented yet.

## Structure

```
apps/api       Node.js + Fastify REST API
apps/web       React + Vite admin back office
apps/mobile    React Native + Expo client app
packages/shared    Shared types, contracts, and constants
packages/database  Future Drizzle ORM, SQLite schema, and client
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
- `pnpm typecheck` typechecks the workspace
- `pnpm format` formats with Prettier
- `pnpm format:check` checks formatting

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
- Web: http://localhost:5173
- Mobile: Expo dev server on port 8081

Environment templates live in each app as `.env.example`. Do not commit real `.env` files.

## Packages

- `@rentflow/shared` holds code used by the API, web app, and mobile app. Domain types are not added yet. A health contract exists so workspace imports can be verified.
- `@rentflow/database` is the boundary for the future database client. No schema is defined yet.
- `@rentflow/config` publishes the shared TypeScript presets. Application code extends those presets instead of copying compiler options.
