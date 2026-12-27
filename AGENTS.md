# RentFlow

Vehicle rental monorepo. Do not invent domain behavior.

- Setup and commands: [README.md](README.md)
- Diagrams: [ARCHITECTURE.md](ARCHITECTURE.md)
- Design tokens: [Design.md](Design.md) (do not edit). Layout and HTML refs: [design/README.md](design/README.md)

## Layout

- `apps/api` — Fastify REST API. Depends on `@rentflow/shared` and `@rentflow/database`.
- `apps/web` — React + Vite admin. Depends on `@rentflow/shared` and `@rentflow/client`. `ADMIN` only. After login, `GET /users/me` must return `ADMIN`; a `CLIENT` sees a blocked screen until logout.
- `apps/mobile` — Expo client, iOS and Android only. Depends on `@rentflow/shared` and `@rentflow/client`. `CLIENT` only. After login, `GET /users/me` must return `CLIENT`; an `ADMIN` sees a blocked screen. A missing token sends `(app)` to `/login`. A `CLIENT` token sends `(auth)` to `/explore`. `EXPO_PUBLIC_API_URL` is the API base. `EXPO_PUBLIC_WEB_URL` is the web origin for `/terms` and `/privacy` (`embed=1` and the app language).
- `packages/client` — HTTP client, one folder per domain (`api.ts`, `query.ts`). `interface.ts` holds types the client owns. Shared models stay in `@rentflow/shared`. Apps pass `baseUrl`, `getToken`, and `onUnauthorized`. No app imports.
- `packages/shared` — enums, models, reservation date rules, cost. No app imports.
- `packages/database` — Drizzle schema, Postgres client, migrations. No app imports.
- `packages/config` — TypeScript presets. Apps extend these; do not copy compiler options.
- `design/` — HTML visual references. Layout rules live in [design/README.md](design/README.md). Tokens live in [Design.md](Design.md).

## Domain

Postgres on Supabase: `users`, `vehicle_categories`, `vehicles`, `reservations`, `contracts`, `rental_terms`. A vehicle belongs to one category. A contract references one reservation. `rental_terms` is a singleton (`id` `default`). FK deletes are restricted. Private buckets `vehicles`, `documents`, `licenses`, `signatures`, and `contracts` are served by the API.

- Roles: `CLIENT`, `ADMIN`. Wrong role is `403`. A client reading another user's reservation or contract gets `404`.
- Vehicle status: `AVAILABLE`, `RENTED`, `INSPECTION`, `CLEANING`, `MAINTENANCE`. Categories are `ACTIVE` or `INACTIVE` rows with a case-insensitive unique name, not an enum. Sign → `RENTED`. Complete, or cancel after active → `INSPECTION`. Admin: `INSPECTION` → `CLEANING` → `AVAILABLE`, or `INSPECTION` → `MAINTENANCE`. Cancel signed before `ACTIVE` → `AVAILABLE`.
- Reservation status: `PENDING`, `APPROVED`, `ACTIVE`, `COMPLETED`, `CANCELLED`. `PENDING`, `APPROVED`, and `ACTIVE` block the vehicle. `POST /reservations` is `CLIENT` only. Vehicle must be `AVAILABLE`; dates must not overlap a blocking reservation. Stored as `PENDING` in the vehicle currency. `APPROVED` → `ACTIVE` only after a signed contract; admin UI hides Mark active until then.
- Money is integer cents. Vehicle is `DOP` or `USD`; reservation copies that currency. Length is UTC calendar days from `startDate` until `endDate`. Start is today or later; end is at least one day after start. Cost lives in `@rentflow/shared`.
- Contract exists only for `APPROVED`, one per reservation. `POST /contracts` is multipart (`reservationId`, signature, optional `driverLicense`). No profile license → `driverLicense` required and saved to `documents` + `documentUrl`. API compresses license and signature, writes the PDF, holds the license in `licenses` by contract id, sets vehicle `RENTED`. Signature file is not kept. No license or signature base64 in Postgres. `GET /contracts/:id` is summary only. `GET /contracts/:id/license` streams the hold; `404` after delete. Complete keeps the hold. `INSPECTION` → `CLEANING` deletes that vehicle's last hold. `INSPECTION` → `MAINTENANCE` keeps it until `AVAILABLE`. Next `AVAILABLE` deletes leftover holds, including cancel before `ACTIVE`. After a hold ends, profile `documents` is deleted and `documentUrl` cleared only if that user has no `PENDING`, `APPROVED`, or `ACTIVE` rental and no other held license. PDF licenses skip Sharp.
- Rental terms: one text body. Signed-in `GET /rental-terms`, `ADMIN` `PATCH`. `{{dates}}` is the rental period on the mobile sign screen.
- Auth is JWT. Login and register return `{ accessToken, user }`. Register requires `privacyAccepted: true`. Token carries `sub` and `tokenVersion`. Missing, closed, or stale token is `401`. Role comes from the database. Logout and password change bump `tokenVersion`. Password change returns a new `{ accessToken }`. Web session is the access token; `401` clears it and sends `/login`. Production refuses a missing, short, or placeholder `JWT_SECRET`, and refuses `SEED_ON_START=true`. Five failed logins lock 15 minutes; locked login still returns `401 INVALID_CREDENTIALS`.
- `DELETE /users/me` is blocked with `409 ACCOUNT_IN_USE` while a rental is open or a license is held. Else it anonymizes name, email, and phone, replaces the password hash, and deletes leftover profile files. Signed PDF and reservation history stay.

API prefix `/api/v1`. Health is `GET /health`. Swagger is `/docs` on local only. Production refuses `CORS_ORIGIN` `*` or blank. Public reads: `GET /vehicles/catalog`, `GET /vehicles/:id`, `GET /vehicles/:id/image`, `GET /vehicle-categories/active`. `GET /vehicles` is `ADMIN` only. Unauthenticated `GET /vehicles/:id` returns `{ id, brand, model, year, imageUrl }` only.

Lists for users, vehicles, categories, reservations, and contracts return the array when `page` and `pageSize` are both omitted. Either field returns `{ items, page, pageSize, total }`. `page` defaults to 1, `pageSize` to 20, max 100. Invalid page is `400`.

Mobile: explore uses `GET /vehicles/catalog` (12 per page) and `GET /vehicle-categories/active`. License picks set `preferredAssetRepresentationMode` to `Compatible`, then JPEG, long side 1600, quality 0.8. Signing uses `react-native-signature-ink`.

## Web

TanStack Router and TanStack Query. Forms use react-hook-form and Zod. Feature UI lives in `apps/web/src/features/<name>`. Shared UI lives in `apps/web/src/components`.

Routes: `/login`, `/terms`, `/privacy`, `/dashboard`, `/vehicles`, `/categories`, `/reservations`, `/contracts`, `/clients`, `/users`, `/profile`. `/terms` and `/privacy` are public. Copy is Spanish by default, with English. Locale is `rentflow.locale`. Strings live in `apps/web/src/i18n/locales`.

## Commands

Run from the repo root. Node is pinned in `mise.toml` (`24.22.1`). `engines` allows `>=22`. Package manager is pnpm 10.34.9. Java 17 (Zulu) is pinned in `mise.toml` and is required for the Expo Android build.

- `pnpm dev` — API, web, and Expo
- `pnpm dev --filter=@rentflow/api` — one app (`@rentflow/web` or `@rentflow/mobile`), after its packages build
- `pnpm --filter @rentflow/<name> test` — one package
- `pnpm lint`, `pnpm test`, `pnpm test:watch`, `pnpm typecheck`, `pnpm build`
- `pnpm format` / `pnpm format:check`
- `pnpm db:migrate`, `pnpm db:seed`

API: http://localhost:3001/health. Docs: http://localhost:3001/docs. Web: http://localhost:5173. Expo: port 8081.

`pnpm db:seed` creates `admin@rentflow.local` / `Admin123!`, `client@rentflow.local` / `Client123!`, an active Sedan category, and sample vehicles.

## Code

- ESM. API imports use the `.js` extension (`./routes/health.js`).
- Shared contracts live in `@rentflow/shared` before apps duplicate them.
- Apps import `@rentflow/shared` and `@rentflow/client` from `dist`. After changing package source, rebuild that package or restart `pnpm dev`. A stale `dist` leaves the UI on old values.
- API calls, query keys, and React Query hooks live in `@rentflow/client`. Apps do not add a second client. Spanish error text stays in the web app.
- Tests are Vitest, colocated with the code they cover.
- Env templates are `.env.example`. Never commit real `.env` files.
- Change only the files the task needs. Match existing style in the file you edit.
- After UI, routing, or client-state changes, exercise the flow in the browser before calling it done.
