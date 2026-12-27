# RentFlow

Vehicle rental monorepo. The API and admin back office cover auth, users, fleet, reservations, contracts, and rental terms. The Expo app is the client foundation: session guards, Spanish and English, and the explore catalog. Login and register store the access token. Register requires the privacy checkbox and stores `privacyAcceptedAt`. Explore reads the public vehicle catalog. Profile reads `GET /users/me`, can edit the name, and change the password. Clients create reservations, then contracts list signed rows, open PDFs, and sign approved reservations. Signing loads `GET /rental-terms` for the terms text (`{{dates}}` becomes the rental period). Settings open `/terms` and `/privacy` in a WebView of the public web pages, close the client account, call `POST /auth/logout`, and keep language local. Do not invent domain behavior. Flow diagrams: [ARCHITECTURE.md](ARCHITECTURE.md).

## Layout

- `apps/api` — Fastify REST API. Depends on `@rentflow/shared` and `@rentflow/database`.
- `apps/web` — React + Vite admin back office. Depends on `@rentflow/shared` and `@rentflow/client`. `ADMIN` only. Login stores the access token. After login, `GET /users/me` must return `ADMIN`; a `CLIENT` sees a screen that sends them to the mobile app.
- `apps/mobile` — Expo client app for iOS and Android. Depends on `@rentflow/shared` and `@rentflow/client`. `CLIENT` only. Explore lists available vehicles from `GET /vehicles/catalog` (12 per page) and active categories from `GET /vehicle-categories/active`. Search matches brand, model, or category name. Rent loads `GET /vehicles/:id` and creates reservations with `POST /reservations`. Profile loads `GET /users/me` and edits the name with `PATCH /users/me`. Password change uses `PATCH /users/me/password`. Contracts list `GET /contracts` joined with `GET /reservations` for vehicle/dates; pending reservations show as waiting, approved ones without a contract show Sign. Signing loads `GET /rental-terms` and uses `POST /contracts` multipart (`reservationId`, `driverLicense`, `signature`) with `react-native-signature-ink`. License picks set `preferredAssetRepresentationMode` to `Compatible` so iPhone HEIC becomes JPEG, then resize to JPEG, long side 1600, quality 0.8 before upload. PDF uses `GET /contracts/:id/pdf`. Settings open `/privacy` and `/terms`, close the account with `DELETE /users/me`, log out with `POST /auth/logout`, and keep language local. `/privacy` and `/terms` load the public web pages in a WebView (`embed=1` and the app language). `EXPO_PUBLIC_API_URL` is the API base URL. `EXPO_PUBLIC_WEB_URL` is the web origin for those pages. A missing token sends `(app)` to `/login`. After login, `GET /users/me` must return `CLIENT`; an `ADMIN` sees a screen that sends them to the web back office. A `CLIENT` token sends `(auth)` to `/explore`.
- `packages/client` — HTTP client plus one folder per domain (`auth`, `users`, `categories`, `vehicles`, `reservations`, `contracts`, `rental-terms`). Each folder has `api.ts` and `query.ts`. `interface.ts` holds types the client owns. Shared models stay in `@rentflow/shared`. Apps pass `baseUrl`, `getToken`, and `onUnauthorized`. No app imports.
- `packages/shared` — domain enums, models, reservation date rules, and cost calculation. No app imports. `@rentflow/client` depends on it.
- `packages/database` — Drizzle schema, Postgres client, and migrations. No app imports.
- `packages/config` — shared TypeScript presets. Apps extend these; do not copy compiler options.
- `design/` — HTML references for back office and mobile. Visual source, not behavior.

UI follows `Design.md`: dark surfaces (`#121212`, `#1E1E1E`), `#FFAA00` only for primary actions, no drop shadows, Space Grotesk headings, Geist body, Space Mono for ids and money.

## Domain

Postgres tables on Supabase: `users`, `vehicle_categories`, `vehicles`, `reservations`, `contracts`, `rental_terms`. A vehicle belongs to one category. A contract references one reservation. `rental_terms` is a singleton row (`id` `default`) with the contract terms body. Deletes are restricted on every foreign key. Private buckets `vehicles`, `documents`, `licenses`, `signatures`, and `contracts` are served by the API.

- Roles: `CLIENT`, `ADMIN`. The web app allows `ADMIN` only. A `CLIENT` token stays signed in and sees the blocked screen until logout.
- Vehicle status: `AVAILABLE`, `RENTED`, `INSPECTION`, `CLEANING`, `MAINTENANCE`. Categories are rows (`ACTIVE` or `INACTIVE`) with a case-insensitive unique name. They are not a fixed enum. Signing a contract sets the vehicle to `RENTED`. Completing an active rental, or cancelling after it was active, sets `INSPECTION`. Admin moves `INSPECTION` → `CLEANING` → `AVAILABLE`, or `INSPECTION` → `MAINTENANCE` if a problem is found. Cancelling a signed rental before it becomes `ACTIVE` sets the vehicle back to `AVAILABLE`.
- Reservation status: `PENDING`, `APPROVED`, `ACTIVE`, `COMPLETED`, `CANCELLED`. `PENDING`, `APPROVED`, and `ACTIVE` block the vehicle. `POST /reservations` is `CLIENT` only. The vehicle must be `AVAILABLE`, and the dates must not overlap a blocking reservation. The row is stored as `PENDING` in the vehicle currency. `APPROVED` becomes `ACTIVE` only after a signed contract exists; the admin UI hides Mark active until then.
- Money is integer cents. A vehicle is `DOP` or `USD`, and a reservation copies that currency when it is created. Rental length is the UTC calendar days from `startDate` until `endDate`. Start is today or later, and end is at least one day after start. Cost lives in `@rentflow/shared`.
- A contract exists only for an `APPROVED` reservation, one per reservation. `POST /contracts` is multipart (`reservationId`, signature image, and optional `driverLicense`). If the user has no profile license, `driverLicense` is required and saved to their profile (`documents` bucket + `documentUrl`); future contracts reuse the profile license without re-uploading. The API compresses the license and signature one at a time, writes the PDF with the signature, holds the license in `licenses` keyed by contract id, and sets the vehicle status to `RENTED`. It does not keep the signature file after the PDF is saved, and it does not write license or signature base64 to Postgres. `GET /contracts/:id` returns summary fields only. `GET /contracts/:id/license` streams the held file to the owner or an admin, and `404` after it is deleted. Completing a rental keeps the hold. `INSPECTION` → `CLEANING` deletes that vehicle’s last held license. `INSPECTION` → `MAINTENANCE` keeps it until the vehicle is `AVAILABLE`. Next `AVAILABLE` deletes any leftover hold, including cancel before `ACTIVE`. After a hold ends, the profile `documents` file is deleted and `documentUrl` is cleared only if that user has no `PENDING`, `APPROVED`, or `ACTIVE` rental and no other held license. PDF licenses skip Sharp and are rewritten after parse.
- Rental terms are one editable text body (`GET /rental-terms` for signed-in users, `PATCH /rental-terms` for `ADMIN`). The body may include `{{dates}}` for the reservation period on the mobile sign screen.
- Auth is JWT. Login and register return `{ accessToken, user }`. Register requires `privacyAccepted: true`. The token carries `sub` and `tokenVersion`. Each request loads the user, rejects a missing, closed, or stale token with `401`, and authorizes from the database role. `POST /auth/logout` and password change bump `tokenVersion`. Password change returns a new `{ accessToken }`. Web session is the access token. `401` clears it and sends the user to `/login`. The wrong role is `403`. A client reading another user's reservation or contract gets `404`. In production the API refuses a missing, short, or placeholder `JWT_SECRET`, and refuses `SEED_ON_START=true`. Five failed logins lock the account for 15 minutes. A locked login still returns `401 INVALID_CREDENTIALS`.
- Client account close is `DELETE /users/me`. It is blocked with `409 ACCOUNT_IN_USE` while a rental is open or a license is still held. Otherwise it anonymizes name, email, and phone, replaces the password hash, and deletes leftover profile files. The signed PDF and reservation history stay.

API prefix is `/api/v1`. Health is `GET /health`. Swagger is `/docs` on local only, and off in tests and production. In production the API refuses to start when `CORS_ORIGIN` is `*` or blank. Public reads: `GET /vehicles/catalog`, `GET /vehicles/:id`, `GET /vehicles/:id/image`, `GET /vehicle-categories/active`. `GET /vehicles` is `ADMIN` only. Unauthenticated `GET /vehicles/:id` returns only `{ id, brand, model, year, imageUrl }`. A valid token returns the full vehicle.

- Auth: register, login, logout.
- Users: me, password, profile license read, client account close, admin list/create/update/delete.
- Categories: admin list, create, update, delete (`/vehicle-categories`). `GET /vehicle-categories/active` is public and returns `{ id, name }` for `ACTIVE` rows.
- Vehicles: list (`ADMIN`), catalog, get, create, update, delete, image. Writes are admin. Unauthenticated get returns `{ id, brand, model, year, imageUrl }` only. `imageUrl` is null or an `/api/v1/vehicles/:id/image` path. `GET /vehicles/catalog` returns available vehicles only, as `{ items, page, pageSize, total }`. Each item includes `categoryName`. `q` matches brand, model, or category name. `categoryId` filters one category. `page` starts at 1. `pageSize` defaults to 20 and caps at 100. A stored photo is `GET /vehicles/:id/image` with `Cache-Control: public, max-age=86400`. Upload or replace sets `imageUrl` to `/api/v1/vehicles/:id/image?v=<timestamp>`. The API stores vehicle photos as WebP and license images as JPEG after Sharp compresses them. HEIC is rejected. Deleting a vehicle removes the `vehicles` object. License documents and contract PDFs send `Cache-Control: private, no-store`.
- Reservations: create, list, get, approve, reject, status. `CLIENT` creates; both list and get; `ADMIN` decides.
- Contracts: create, list, get, pdf, held license. `CLIENT` signs; both read.
- Rental terms: get (signed in), update (`ADMIN`).

Users, vehicles, categories, reservations, and contracts lists return the array when `page` and `pageSize` are both omitted. Sending either one returns `{ items, page, pageSize, total }`. `page` defaults to 1 and `pageSize` to 20, with a maximum of 100. A page past the end is an empty `items` list with the real total. Invalid `page` or `pageSize` is `400`.

## Web

TanStack Router and TanStack Query. Forms use react-hook-form and Zod. Feature UI lives in `apps/web/src/features/<name>`. Shared UI lives in `apps/web/src/components`.

Routes: `/login`, `/terms`, `/privacy`, `/dashboard`, `/vehicles`, `/categories`, `/reservations`, `/contracts`, `/clients`, `/users`, `/profile`. `/terms` and `/privacy` are public. Login and `/profile` link to those pages. `/profile` edits the admin profile and rental terms. `/` redirects to the dashboard when a token exists, otherwise to login. A missing token sends authenticated routes to `/login`. After login, `GET /users/me` must return `ADMIN`; a `CLIENT` sees a screen that sends them to the mobile app.

User-facing copy is Spanish by default, with English. The locale is stored as `rentflow.locale`. Strings live in `apps/web/src/i18n/locales`.

## Responsive

Web app only. Compact is `max-width: 1023px`. `lg` (1024px) and up is desktop. Layouts switch with Tailwind breakpoints.

- Shell: sidebar at `lg+` (collapse stored as `rentflow.sidebar-collapsed`). Below `lg`, top bar, slide-over nav, and bottom bar.
- Lists: `ResponsiveRecords`. Stacked cards at every width. Its table needs 1024px of space, and the shell caps page content at `max-w-5xl` (960px after padding), so the table never shows.
- At `lg+`, create, edit, detail, and any multi-field panel use `Dialog` with `layout="drawer"`. Centered modals are only for alerts (`ConfirmDialog`) and the vehicle photo preview.
- Contract detail is not a dialog. It is an inline panel beside the list at `xl` and below the list on smaller widths.
- Below `lg`, forms, dialog detail, alerts, and the photo preview are bottom sheets. No side drawer and no centered modal.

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
- Apps import `@rentflow/shared` and `@rentflow/client` from `dist`. After changing package source (enums, types, APIs), rebuild that package (`pnpm --filter @rentflow/shared build` or `@rentflow/client`) or restart `pnpm dev` so Turbo rebuilds it. A stale `dist` leaves the UI on old values.
- API calls, query keys, and React Query hooks live in `@rentflow/client`. Apps do not add a second client. Spanish error text stays in the web app.
- Tests are Vitest, colocated with the code they cover.
- Env templates are `.env.example`. Never commit real `.env` files.
- Change only the files the task needs. Match existing style in the file you edit.
- After UI, routing, or client-state changes, exercise the flow in the browser before calling it done.
