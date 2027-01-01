# RentFlow

Vehicle rental management system. This repository is the TypeScript monorepo foundation for the API, the agency office, and the client mobile app.

The API in `apps/api` is the source of truth for vehicles, reservations, customers, and signed contracts.

## Screenshots

Mobile catalog, office fleet, office reservations, and a signed contract PDF.

<p>
  <img src="evidence/app/e1-01-catalog-category.png" alt="Mobile catalog filtered to Sedan" width="240" />
  <img src="evidence/web/e2-01-fleet.png" alt="Office fleet list" width="480" />
</p>
<p>
  <img src="evidence/web/e2-06-reservations.png" alt="Office reservations list" width="480" />
  <img src="evidence/app/e3-06-contract-pdf.png" alt="Signed rental contract PDF on mobile" width="240" />
</p>

## Structure

```
apps/api       Node.js + Fastify REST API
apps/web       React + Vite agency office
apps/mobile    React Native + Expo client app
packages/shared    Shared types, contracts, and constants
packages/client    API client, query hooks, and mutation hooks
packages/database  Drizzle ORM, Postgres schema, and migrations
packages/config    Shared TypeScript configuration
```

`apps/api` may depend on `@rentflow/shared` and `@rentflow/database`.
`apps/web` depends on `@rentflow/shared` and `@rentflow/client`.
`apps/mobile` depends on `@rentflow/shared` and `@rentflow/client`.
`packages/client` depends on `@rentflow/shared`. It does not depend on application code.
`packages/shared` and `packages/database` do not depend on application code.

## Architecture

Diagrams (system, schema, API edge, web, mobile) live in [ARCHITECTURE.md](ARCHITECTURE.md).

The API is the only writer. The web app is the agency office (`AGENCY` and agency `STAFF`) and the owner panel (`OWNER` and owner `STAFF`). A `CLIENT` who signs in sees a blocked screen and can log out. Agency signup is `/register`. The Expo app is the client for iOS and Android. Both clients call the API through `@rentflow/client`. Domain rules live in `@rentflow/shared`. HTTP calls, query keys, and React Query hooks live in `@rentflow/client`. Each app passes its base URL, access token, and 401 handler. Login and register store the access token. Explore reads the public vehicle catalog. The Agencies tab lists agencies and opens an agency profile with that agency's cars. Profile reads the current user, can edit the name, and change the password. Clients create reservations, then contracts list signed rows, open PDFs, and sign approved ones. Signing shows rental terms from `GET /rental-terms?agencyId=` for that reservation's agency. Register requires the privacy notice. Settings open the public web `/terms` and `/privacy` pages in a WebView, can close the account, log out through the API, and keep language local. Postgres and private file buckets live on Supabase.

Private buckets: `vehicles`, `documents`, `licenses`, `signatures`, `contracts`, `agencies`. The API stores the object and returns its own URL (`/api/v1/.../image`, `/document`, `/pdf`, or `/logo`).

## Design

Tokens, type, and color live in [`Design.md`](Design.md). Web layout lives in [`design/README.md`](design/README.md). Screen references live in `design/` and publish to [GitHub Pages](https://anotherdar.github.io/rentflow/). Open [`design/index.html`](design/index.html) for the back office and client app screens.

## Database

Money is integer cents. A vehicle is `DOP` or `USD`, and a reservation copies that currency. Deletes are restricted on every foreign key. The ER diagram is in [ARCHITECTURE.md](ARCHITECTURE.md#database).

## API

Prefix is `/api/v1`. `GET /health` and `GET /docs` sit outside that prefix. Swagger is on for local development only. It is off in tests and in production.

CORS, rate limits, and response headers run before the route handler. `/health` is not counted. Allowed methods are `GET`, `HEAD`, `POST`, `PATCH`, and `DELETE`. Request-path diagrams are in [ARCHITECTURE.md](ARCHITECTURE.md#edge).

`TRUST_PROXY=true` counts the forwarded client IP. Leave it unset when the API is reached directly. The auth cap cannot exceed `RATE_LIMIT_MAX`.

Helmet sets `nosniff`, `X-Frame-Options: DENY`, and `Cross-Origin-Resource-Policy: cross-origin`. Content-Security-Policy stays off while Swagger is enabled.

Defaults: `RATE_LIMIT_MAX=100`, `RATE_LIMIT_WINDOW_MS=60000`, `AUTH_RATE_LIMIT_MAX=10`. Five failed logins lock that account for 15 minutes. Locked login still returns `401 INVALID_CREDENTIALS`.

A protected route checks the bearer JWT, loads the user, and rejects a missing, closed, or stale `tokenVersion` with `401`. Role comes from the database. The wrong role is `403`. A client reading another user's reservation or contract gets `404`. `POST /auth/logout` bumps `tokenVersion`. Password change does the same and returns a new access token. Production refuses a short or placeholder `JWT_SECRET` and refuses `SEED_ON_START=true`.

Public reads: `GET /agencies`, `GET /agencies/:slug`, `GET /agencies/:slug/logo`, `GET /vehicles/catalog`, `GET /vehicles/:id`, `GET /vehicles/:id/image`, `GET /vehicle-categories/active`. `GET /vehicles` is office only. Unauthenticated `GET /vehicles/:id` returns `{ id, brand, model, year, imageUrl, agencyId, agencySlug, agencyName }`. A signed-in client or office user gets the full vehicle. Catalog pages available vehicles from every agency (`page`, `pageSize` default 20, max 100) and searches brand, model, or category name. Optional `category`, `agencyId`, or `agencySlug` filters the catalog. Stored vehicle photos and agency logos cache for one day; a new upload changes the URL query so clients fetch the replacement. License documents and contract PDFs are not cached.

Uploads stay capped at 10MB. The API detects the real image type, rejects HEIC, and stores compressed bytes: vehicle photos as WebP (long side 1280), licenses as JPEG (long side 1600), signatures as PNG or JPEG fitted to the PDF box. PDF licenses are parsed and rewritten before storage. Deleting a vehicle also removes its stored photo.

Users, vehicles, categories, reservations, and contracts lists return the full array unless `page` or `pageSize` is sent. Either field returns `{ items, page, pageSize, total }`. `page` defaults to 1 and `pageSize` to 20, with a maximum of 100.

| Area         | Who                                                  | Routes                                                                                                       |
| ------------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Auth         | public / signed in                                   | `POST /auth/register`, `POST /auth/register-agency`, `POST /auth/login`, `POST /auth/logout`                 |
| Agencies     | public reads; office profile                         | `GET /agencies`, `GET /agencies/:slug`, `GET /agencies/:slug/logo`, `GET/PATCH /agencies/me`, `POST /agencies/me/logo` |
| Profile      | signed in                                            | `GET/PATCH /users/me`, `PATCH /users/me/password`, `DELETE /users/me`                                       |
| Users        | office staff                                         | `GET/POST /users`, `GET/PATCH/DELETE /users/:id`, `GET /clients`, `GET /users/:id/document`                  |
| Categories   | office                                               | `GET/POST /vehicle-categories`, `PATCH/DELETE /vehicle-categories/:id`                                       |
| Fleet        | office list and writes; public catalog/image; get is public teaser or full when signed in | `GET/POST /vehicles`, `PATCH/DELETE /vehicles/:id` |
| Reservations | `CLIENT` creates; client and office list and get; office decides | `POST/GET /reservations`, `GET /reservations/:id`, `POST .../approve`, `POST .../reject`, `PATCH .../status` |
| Contracts    | `CLIENT` signs; client and office read               | `POST/GET /contracts`, `GET /contracts/:id`, `GET /contracts/:id/pdf`, `GET /contracts/:id/license`          |
| Rental terms | office reads own terms; `CLIENT` reads `?agencyId=`; office updates | `GET/PATCH /rental-terms`                                                                                    |
| Deals        | agency office                                        | `GET/POST /deals`, `PATCH/DELETE /deals/:id`                                                                |
| Owner billing | `OWNER` or owner `STAFF`                            | `POST/GET /owner/agencies/:id/payments`, `PATCH /owner/agencies/:id/plan`, boosts, campaigns                 |

Login and register return `{ accessToken, user }`. The web app keeps that token as the session and sends the user to `/login` on `401`. After login, `GET /users/me` must return `AGENCY` or `STAFF`; a `CLIENT` sees a blocked screen until they log out.

### Reservation

`POST /reservations` is `CLIENT` only. Dates come from `@rentflow/shared`: start is today or later in UTC, end is at least one UTC day after start, and `totalCost` is `dailyRate * days`. When the start date falls inside an active deal, the stored total uses the deal daily rate. The vehicle must be `AVAILABLE`, and the range must not overlap a `PENDING`, `APPROVED`, or `ACTIVE` reservation for that vehicle. The row is stored as `PENDING` in the vehicle currency. Lifecycle diagram: [ARCHITECTURE.md](ARCHITECTURE.md#reservation-lifecycle).

`POST /reservations/:id/approve` moves `PENDING` to `APPROVED`. `POST /reservations/:id/reject` cancels a `PENDING` reservation. `PATCH /reservations/:id/status` only accepts the edges above. `APPROVED` → `ACTIVE` also needs a signed contract.

A contract exists only for an `APPROVED` reservation, and only one per reservation. `POST /contracts` is multipart: `reservationId`, a license file, and a signature image. The API renders a PDF with the signature, holds the license in storage, and saves the contract without license or signature base64. `GET /contracts/:id` returns summary fields. `GET /contracts/:id/pdf` streams the PDF. `GET /contracts/:id/license` streams the held license until cleaning, or until the vehicle is available after maintenance. `DELETE /users/me` closes a client account when no rental is open and no license is held. `rental_terms` is one text body per agency. Office users read and update their agency row. A client reads `GET /rental-terms?agencyId=` for that reservation's agency. The mobile sign screen replaces `{{dates}}` with the rental period.

## Principles

- **DRY.** Domain types, reservation date rules, and cost calculation live in `@rentflow/shared`. API calls and React Query hooks live in `@rentflow/client`. TypeScript presets live in `@rentflow/config`. Apps use those packages. They do not copy them.
- **YAGNI.** Add only what the current domain needs: auth, users, fleet, reservations, and contracts. No unused endpoints, flags, or layers.
- **KISS.** Prefer the smallest change that matches the file you are editing. One path that does the job. No stubs, stand-ins, or extra abstraction.

## Prerequisites

- Node.js 24 (pinned in `mise.toml`; Node 22 or newer also works)
- pnpm 10.34.9
- Java 17 (Zulu, pinned in `mise.toml`). Required for the Expo Android build in `apps/mobile`.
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
- `pnpm db:migrate` applies Postgres migrations
- `pnpm db:seed` creates two agencies, their office logins, a client, and sample vehicles. `rentflow` is on Fleet with a boost, a deal, and a campaign. `norte-rentals` stays Free.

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
- Mobile: Expo dev server on port 8081. Copy `apps/mobile/.env.example` to `apps/mobile/.env` and set `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_WEB_URL`. Do not hardcode the host in the app.

Copy `apps/api/.env.example` to `apps/api/.env` before running the API outside Docker. Set `CORS_ORIGIN` to the web origin before production. `DATABASE_URL` is the Supabase Postgres connection. Vehicle images, license documents, and contract files live in private Supabase Storage buckets. Money is integer cents in `DOP` or `USD`. A reservation copies the vehicle currency. Rental length is the number of UTC calendar days from `startDate` until `endDate`.

`pnpm db:seed` creates `owner@rentflow.local` / `Owner123!`, `admin@rentflow.local` / `Admin123!`, `norte@rentflow.local` / `Admin123!`, `client@rentflow.local` / `Client123!`, plus sample vehicles. Apply `pnpm db:migrate` before seed so the billing tables exist.

Public `/plans` shows Free, Fleet, and Plus. The office uses `/plan`, `/deals`, and `/campaigns`. Clients pay the agency for the car. An agency pays RentFlow in cash for a plan, a featured car, or a campaign. After the paid-until date the office has 7 days, then a paywall. `/terms` and `/privacy` are the platform terms and privacy notice. They describe the rental role, plan cash records, and personal data. Missing legal identity, contact, hosting region, prices, and refund rules stay marked `[OWNER INPUT REQUIRED]`.

Environment templates live in each app as `.env.example`. Do not commit real `.env` files.

## Docker

`docker-compose.yml` builds two images from the root `Dockerfile`. The mobile app is not included.

- `api` installs the workspace, builds `@rentflow/shared`, `@rentflow/database`, and `@rentflow/api`, then runs `node dist/server.js` on port 3001. The same stage also builds `@rentflow/client` before the web app. Compose passes `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, and `CORS_ORIGIN` from your shell. Seed locally with `pnpm db:seed`; Compose does not seed on start. The API image sets `MALLOC_ARENA_MAX=2` before Node starts.
- `web` builds `@rentflow/web` with `VITE_API_URL=http://localhost:3001` and nginx 1.30.8 serves `apps/web/dist`. That is the stable release with the CVE-2026-132779 fix. Routes that are not files fall back to `index.html`, without `alias`. The browser calls the API on the host, so that URL stays `http://localhost:3001`. Nginx CSP allows that API origin for `connect-src` and `img-src`.

```sh
docker compose up --build
```

- API: http://localhost:3001/health
- Web: http://localhost:5173

## Packages

- `@rentflow/shared` holds the domain types, reservation date rules, and cost calculation used by the API, web app, and mobile app.
- `@rentflow/client` holds the HTTP client. Each domain folder has an API file and a query file. `interface.ts` holds types the client owns. Shared models stay in `@rentflow/shared`. Web and Expo each supply the base URL, token, and 401 handler.
- `@rentflow/database` holds the Drizzle schema, Postgres client, and migrations.
- `@rentflow/config` publishes the shared TypeScript presets. Application code extends those presets instead of copying compiler options.
