# RentFlow

Vehicle rental monorepo. Do not invent domain behavior.

- Setup and commands: [README.md](README.md)
- Diagrams: [ARCHITECTURE.md](ARCHITECTURE.md)
- Design tokens: [Design.md](Design.md) (do not edit). Layout and HTML refs: [design/README.md](design/README.md)

## Layout

- `apps/api` — Fastify REST API. Depends on `@rentflow/shared` and `@rentflow/database`.
- `apps/web` — React + Vite agency office and owner panel. Depends on `@rentflow/shared` and `@rentflow/client`. After login, `GET /users/me` sends `OWNER` or `STAFF` with empty `agencyId` to `/owner`. `AGENCY` or agency `STAFF` open the office. A `CLIENT` sees a blocked screen until logout. Agency staff on `/owner` see a blocked screen. Owner staff on an office route go to `/owner`. Public `/register` creates an agency and the first `AGENCY` account.
- `apps/mobile` — Expo client, iOS and Android only. Depends on `@rentflow/shared` and `@rentflow/client`. `CLIENT` only. After login, `GET /users/me` must return `CLIENT`; `OWNER`, `AGENCY`, or `STAFF` sees a blocked screen. A missing token sends `(app)` to `/login`. A `CLIENT` token sends `(auth)` to `/explore`. `EXPO_PUBLIC_API_URL` is the API base. `EXPO_PUBLIC_WEB_URL` is the web origin for `/terms` and `/privacy` (`embed=1` and the app language).
- `packages/client` — HTTP client, one folder per domain (`api.ts`, `query.ts`). `interface.ts` holds types the client owns. Shared models stay in `@rentflow/shared`. Apps pass `baseUrl`, `getToken`, and `onUnauthorized`. No app imports.
- `packages/shared` — enums, models, reservation date rules, cost. No app imports.
- `packages/database` — Drizzle schema, Postgres client, migrations. No app imports.
- `packages/config` — TypeScript presets. Apps extend these; do not copy compiler options.
- `design/` — HTML visual references. Layout rules live in [design/README.md](design/README.md). Tokens live in [Design.md](Design.md).

## Domain

Postgres on Supabase: `agencies`, `users`, `vehicle_categories`, `vehicles`, `reservations`, `contracts`, `rental_terms`, `agency_payments`, `vehicle_boosts`, `vehicle_deals`, `agency_campaigns`. A vehicle belongs to one category and one agency. A contract references one reservation and copies that reservation's `agency_id`. `rental_terms` is one row per agency. FK deletes are restricted. Private buckets `vehicles`, `documents`, `licenses`, `signatures`, `contracts`, and `agencies` are served by the API. `agencies.status` is `ACTIVE` or `SUSPENDED`. `agencies.plan` is `FREE`, `FLEET`, or `PLUS`. New agencies start `FREE`.

- Roles: `OWNER`, `CLIENT`, `AGENCY`, `STAFF`. `OWNER` and `CLIENT` have empty `agencyId`. `AGENCY` belongs to one agency. `STAFF` with empty `agencyId` is owner staff. `STAFF` with `agencyId` is agency staff. Office routes are `AGENCY` or agency `STAFF`, scoped to that agency. Owner routes are `OWNER` or owner `STAFF` and may read every agency and every user. Wrong role is `403`. A client reading another user's reservation or contract gets `404`. Office staff reading another agency's row gets `404`.
- Vehicle status: `AVAILABLE`, `RENTED`, `INSPECTION`, `CLEANING`, `MAINTENANCE`. Categories are `ACTIVE` or `INACTIVE` rows with a case-insensitive unique name per agency, not an enum. Sign → `RENTED`. Complete, or cancel after active → `INSPECTION`. Office: `INSPECTION` → `CLEANING` → `AVAILABLE`, or `INSPECTION` → `MAINTENANCE`. Cancel signed before `ACTIVE` → `AVAILABLE`.
- Reservation status: `PENDING`, `APPROVED`, `ACTIVE`, `COMPLETED`, `CANCELLED`. `PENDING`, `APPROVED`, and `ACTIVE` block the vehicle. `POST /reservations` is `CLIENT` only. Vehicle must be `AVAILABLE`; dates must not overlap a blocking reservation. Stored as `PENDING` in the vehicle currency, with `agencyId` from the vehicle. `APPROVED` → `ACTIVE` only after a signed contract; office UI hides Mark active until then.
- Money is integer cents. Vehicle is `DOP` or `USD`; reservation copies that currency. Length is UTC calendar days from `startDate` until `endDate`. Start is today or later; end is at least one day after start. Cost lives in `@rentflow/shared`. A deal is a percent off one car. Catalog and vehicle reads may include `dealDailyRate` while a deal is open. `POST /reservations` stores the deal total when the start date is inside the deal.
- Agency billing is cash. Caps: `FREE` 5 cars / 1 staff / 0 boosts / 0 deals / 0 campaigns; `FLEET` 25 / 4 / 1 / 2 / 1; `PLUS` 100 / 11 / 5 / 10 / 2. Over cap, `POST /vehicles` and `POST /users` are `409 PLAN_LIMIT`. Owner records `PLAN`, `BOOST`, `CAMPAIGN`, or `LATE_FEE` cash, then sets the plan, boost, or campaign. The agency picks `MONTHLY`, `SEMIANNUAL`, or `YEARLY` on `/plan`. After `plan_ends_at` there are 7 UTC grace days, then office routes return `403 PLAN_PAST_DUE` except login, logout, session, `GET /users/me`, and `GET /agencies/me`. Restore needs unused `PLAN` and `LATE_FEE`. Dropping to `FREE` needs no late fee. Catalog sorts an active boost first, then cars from an agency with an active campaign. Public reads do not include plan, caps, boost, or campaign flags.
- Contract exists only for `APPROVED`, one per reservation. `POST /contracts` is multipart (`reservationId`, signature, optional `driverLicense`). No profile license → `driverLicense` required and saved to `documents` + `documentUrl`. API compresses license and signature, writes the PDF, holds the license in `licenses` by contract id, sets vehicle `RENTED`. Signature file is not kept. No license or signature base64 in Postgres. `GET /contracts/:id` is summary only. `GET /contracts/:id/license` streams the hold; `404` after delete. Complete keeps the hold. `INSPECTION` → `CLEANING` deletes that vehicle's last hold. `INSPECTION` → `MAINTENANCE` keeps it until `AVAILABLE`. Next `AVAILABLE` deletes leftover holds, including cancel before `ACTIVE`. After a hold ends, profile `documents` is deleted and `documentUrl` cleared only if that user has no `PENDING`, `APPROVED`, or `ACTIVE` rental and no other held license. PDF licenses skip Sharp.
- Rental terms: one text body per agency. Office `GET /rental-terms` returns that agency's row. `CLIENT` `GET /rental-terms?agencyId=` returns that agency's terms. Office `PATCH` writes only that agency. `{{dates}}` is the rental period on the mobile sign screen.
- Auth is JWT. Login, register, and register-agency return `{ accessToken, user }`. Register creates `CLIENT`. `POST /auth/register-agency` creates the agency, the first `AGENCY` user, and default terms. Both require `privacyAccepted: true`. Token carries `sub` and `tokenVersion`. Missing, closed, suspended, or stale token is `401`. Role and `agencyId` come from the database. Logout and password change bump `tokenVersion`. Password change returns a new `{ accessToken }`. Web session is the access token; `401` clears it and sends `/login`. Production refuses a missing, short, or placeholder `JWT_SECRET`, and refuses `SEED_ON_START=true`. Five failed logins lock 15 minutes; locked or suspended login still returns `401 INVALID_CREDENTIALS`.
- Owner `POST /owner/users` creates owner `STAFF` only. Suspend sets `suspendedAt` and bumps `tokenVersion`. Restore clears `suspendedAt`. The owner cannot suspend their own user. Suspending the last `OWNER` is `409`. A suspended agency leaves `GET /vehicles/catalog` and `GET /agencies`; `GET /agencies/:slug` is `404`; `POST /reservations` on that agency is `409`. `ACTIVE` rentals keep going.
- Office `GET /users` lists that agency's `AGENCY` and `STAFF`. `POST /users` creates `STAFF` only. A body role of `CLIENT`, `AGENCY`, or `OWNER` is `403`. `GET /clients` lists `CLIENT` users who have a reservation at that agency. Agency staff never create, edit, or delete a `CLIENT` (`404`). A client who never rented from this agency is hidden (`404`).
- `DELETE /users/me` is blocked with `409 ACCOUNT_IN_USE` while a rental is open or a license is held. Else it anonymizes name, email, and phone, replaces the password hash, and deletes leftover profile files. Signed PDF and reservation history stay.

API prefix `/api/v1`. Health is `GET /health`. Swagger is `/docs` on local only. Production refuses `CORS_ORIGIN` `*` or blank. Public reads: `GET /agencies`, `GET /agencies/:slug`, `GET /agencies/:slug/logo`, `GET /vehicles/catalog`, `GET /vehicles/:id`, `GET /vehicles/:id/image`, `GET /vehicle-categories/active`. Catalog items include `agencyId`, `agencySlug`, `agencyName`, and `agencyLogoUrl`. Optional catalog `category` is a name across agencies. `GET /vehicles` is office only. Unauthenticated `GET /vehicles/:id` returns `{ id, brand, model, year, imageUrl, agencyId, agencySlug, agencyName }`. `GET /agencies` lists agencies with an active campaign first.

Lists for users, vehicles, categories, reservations, and contracts return the array when `page` and `pageSize` are both omitted. Either field returns `{ items, page, pageSize, total }`. `page` defaults to 1, `pageSize` to 20, max 100. Invalid page is `400`.

Mobile: explore uses `GET /vehicles/catalog` (12 per page) filtered by category name, and `GET /vehicle-categories/active`. Agencies tab lists `GET /agencies`. Agency profile loads `GET /agencies/:slug` and that agency's catalog. An active deal shows the deal price and the normal price. Booking uses the deal price when the start date is inside the deal. Sign loads `GET /rental-terms?agencyId=`. License picks set `preferredAssetRepresentationMode` to `Compatible`, then JPEG, long side 1600, quality 0.8. Signing uses `react-native-signature-ink`.

## Web

TanStack Router and TanStack Query. Forms use react-hook-form and Zod. Feature UI lives in `apps/web/src/features/<name>`. Shared UI lives in `apps/web/src/components`.

Routes: `/login`, `/register`, `/terms`, `/privacy`, `/plans`, `/dashboard`, `/vehicles`, `/categories`, `/reservations`, `/contracts`, `/clients`, `/users`, `/deals`, `/campaigns`, `/plan`, `/profile`, `/owner`, `/owner/agencies`, `/owner/agencies/:id`, `/owner/users`, `/owner/users/:id`. `/login`, `/register`, `/terms`, `/privacy`, and `/plans` are public. `/terms` and `/privacy` are the platform terms and privacy notice. Copy lives in the web locale files. Missing legal identity, contact, hosting region, prices, and refund rules stay marked `[OWNER INPUT REQUIRED]`. `/users` lists agency staff. `/clients` lists clients who rented from this agency. `/deals` lists, creates, edits, and ends deals. `/campaigns` stays visible; RentFlow starts a campaign after cash. `/plan` shows the office plan. Settings See plans opens `/plan`. A locked office action uses a premium button and an upsell dialog. Past-due office routes show the paywall. Agency profile edits the staff user, agency contact fields, logo, and rental terms. Owner profile edits own name and password only. `/owner/agencies/:id` records cash, sets the plan, and manages boosts and campaigns. Copy is Spanish by default, with English. Locale is `rentflow.locale`. Strings live in `apps/web/src/i18n/locales`.

## Commands

Run from the repo root. Node is pinned in `mise.toml` (`24.22.1`). `engines` allows `>=22`. Package manager is pnpm 10.34.9. Java 17 (Zulu) is pinned in `mise.toml` and is required for the Expo Android build.

- `pnpm dev` — API, web, and Expo
- `pnpm dev --filter=@rentflow/api` — one app (`@rentflow/web` or `@rentflow/mobile`), after its packages build
- `pnpm --filter @rentflow/<name> test` — one package
- `pnpm lint`, `pnpm test`, `pnpm test:watch`, `pnpm typecheck`, `pnpm build`
- `pnpm format` / `pnpm format:check`
- `pnpm db:migrate`, `pnpm db:seed`

API: http://localhost:3001/health. Docs: http://localhost:3001/docs. Web: http://localhost:5173. Expo: port 8081.

`pnpm db:seed` creates agencies `rentflow` and `norte-rentals`, `owner@rentflow.local` / `Owner123!`, `admin@rentflow.local` / `Admin123!`, `norte@rentflow.local` / `Admin123!`, `client@rentflow.local` / `Client123!`, Sedan categories, and sample vehicles. `norte-rentals` stays `FREE`. `rentflow` is seeded on `FLEET` with a used plan payment, a boost, a deal, and a campaign.

## Code

- ESM. API imports use the `.js` extension (`./routes/health.js`).
- Shared contracts live in `@rentflow/shared` before apps duplicate them.
- Apps import `@rentflow/shared` and `@rentflow/client` from `dist`. After changing package source, rebuild that package or restart `pnpm dev`. A stale `dist` leaves the UI on old values.
- API calls, query keys, and React Query hooks live in `@rentflow/client`. Apps do not add a second client. Spanish error text stays in the web app.
- Tests are Vitest, colocated with the code they cover.
- Env templates are `.env.example`. Never commit real `.env` files.
- Change only the files the task needs. Match existing style in the file you edit.
- After UI, routing, or client-state changes, exercise the flow in the browser before calling it done.
