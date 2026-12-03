# RentFlow

Vehicle rental monorepo. The API and admin back office cover auth, users, fleet, reservations, and contracts. The Expo app is still a shell. Do not invent domain behavior.

## Layout

- `apps/api` — Fastify REST API. Depends on `@rentflow/shared` and `@rentflow/database`.
- `apps/web` — React + Vite admin back office. Depends on `@rentflow/shared`.
- `apps/mobile` — Expo client app. Depends on `@rentflow/shared`. Not built out yet.
- `packages/shared` — domain enums, models, reservation date rules, and cost calculation. No app imports.
- `packages/database` — Drizzle schema, Postgres client, and migrations. No app imports.
- `packages/config` — shared TypeScript presets. Apps extend these; do not copy compiler options.
- `design/` — HTML references for back office and mobile. Visual source, not behavior.

UI follows `Design.md`: dark surfaces (`#121212`, `#1E1E1E`), `#FFAA00` only for primary actions, no drop shadows, Space Grotesk headings, Geist body, Space Mono for ids and money.

## Domain

Postgres tables on Supabase: `users`, `vehicles`, `reservations`, `contracts`. Contracts reference one reservation. Vehicle images, license documents, and contract files are in private Supabase Storage buckets and served by the API.

- Roles: `CLIENT`, `ADMIN`. The web app allows `ADMIN` only.
- Vehicle status: `AVAILABLE`, `RENTED`, `MAINTENANCE`. Categories: `SEDAN`, `SUV`, `COMPACT`.
- Reservation status: `PENDING`, `APPROVED`, `ACTIVE`, `COMPLETED`, `CANCELLED`. `PENDING`, `APPROVED`, and `ACTIVE` block the vehicle.
- Money is integer cents. A vehicle is `DOP` or `USD`, and a reservation copies that currency when it is created. Rental length is the UTC calendar days from `startDate` until `endDate`. Start is today or later, and end is at least one day after start. Cost lives in `@rentflow/shared`.
- Auth is JWT. Web session is the access token. `401` clears it and sends the user to `/login`.

API prefix is `/api/v1`. Health is `GET /health`. Swagger is `/docs` on local only.

- Auth: register, login.
- Users: me, password, license document, admin list/create/update/delete.
- Vehicles: list, get, create, update, delete, image. Writes are admin.
- Reservations: create, list, get, approve, reject, status.
- Contracts: create, list, get, pdf.

## Web

TanStack Router and TanStack Query. Forms use react-hook-form and Zod. Feature UI lives in `apps/web/src/features/<name>`. Shared UI lives in `apps/web/src/components`.

Routes: `/login`, `/dashboard`, `/vehicles`, `/reservations`, `/contracts`, `/clients`, `/users`, `/profile`. `/` redirects to the dashboard when a token exists, otherwise to login.

## Responsive

Web app only. Compact is `max-width: 1023px` (`useCompact`). `lg` (1024px) and up is desktop.

- Shell: sidebar at `lg+` (collapse stored as `rentflow.sidebar-collapsed`). Below `lg`, top bar, slide-over nav, and bottom bar.
- Lists: `ResponsiveRecords`. Table at `lg+`, stacked cards when compact.
- At `lg+`, a design file that shows a centered modal is still a drawer. Create, edit, detail, and any multi-field panel use `Dialog` with `layout="drawer"`. Modals are only for alerts (`ConfirmDialog`).
- Below `lg`, sheets only. Forms, detail, and alerts are bottom sheets. No side drawer and no centered modal.

## Commands

Run from the repo root. Node is pinned in `mise.toml` (`>=22`). Package manager is pnpm 10.34.9.

- `pnpm dev` — API, web, and Expo
- `pnpm dev --filter=@rentflow/api|web|mobile` — one app, after its packages build
- `pnpm --filter @rentflow/<name> test` — one package
- `pnpm lint`, `pnpm test`, `pnpm typecheck`, `pnpm build`
- `pnpm format` / `pnpm format:check`
- `pnpm db:migrate`, `pnpm db:seed`

API: http://localhost:3001/health. Docs: http://localhost:3001/docs. Web: http://localhost:5173. Expo: port 8081.

Seed admin: `admin@rentflow.local` / `Admin123!`.

## Code

- ESM. API imports use the `.js` extension (`./routes/health.js`).
- Shared contracts live in `@rentflow/shared` before apps duplicate them.
- Tests are Vitest, colocated with the code they cover.
- Env templates are `.env.example`. Never commit real `.env` files.
- Change only the files the task needs. Match existing style in the file you edit.
- After UI, routing, or client-state changes, exercise the flow in the browser before calling it done.
