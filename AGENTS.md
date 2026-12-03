# RentFlow

Vehicle rental monorepo. Business features are not implemented yet. Do not invent domain behavior unless the task asks for it.

## Layout

- `apps/api` — Fastify REST API. May depend on `@rentflow/shared` and `@rentflow/database`.
- `apps/web` — React + Vite admin back office. May depend on `@rentflow/shared`.
- `apps/mobile` — Expo client app. May depend on `@rentflow/shared`.
- `packages/shared` — types, contracts, constants. No app imports.
- `packages/database` — future Drizzle + SQLite boundary. No schema yet. No app imports.
- `packages/config` — shared TypeScript presets. Apps extend these; do not copy compiler options.

UI work follows `Design.md`: dark surfaces (`#121212`, `#1E1E1E`), `#FFAA00` only for primary actions, no drop shadows, Space Grotesk headings, Geist body, Space Mono for ids and money.

## Commands

Run from the repo root. Node is pinned in `mise.toml` (`>=22`). Package manager is pnpm 10.34.9.

- `pnpm dev` — API, web, and Expo
- `pnpm dev --filter=@rentflow/api|web|mobile` — one app, after its packages build
- `pnpm --filter @rentflow/<name> test` — one package
- `pnpm lint`, `pnpm test`, `pnpm typecheck`, `pnpm build`
- `pnpm format` / `pnpm format:check`

API: http://localhost:3001/health. Web: http://localhost:5173. Expo: port 8081.

## Code

- ESM. API imports use the `.js` extension (`./routes/health.js`).
- Shared contracts live in `@rentflow/shared` before apps duplicate them.
- Tests are Vitest, colocated with the code they cover.
- Env templates are `.env.example`. Never commit real `.env` files.
- Change only the files the task needs. Match existing style in the file you edit.
- After UI, routing, or client-state changes, exercise the flow in the browser before calling it done.
