# RentFlow

Vehicle rental management system. This repository is the TypeScript monorepo foundation for the API, the admin back office, and the client mobile app.

The API in `apps/api` is the source of truth for vehicles, reservations, customers, and signed contracts.

## Structure

```
apps/api       Node.js + Fastify REST API
apps/web       React + Vite admin back office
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

The API is the only writer. The web app is the admin back office (`ADMIN` only). The Expo app is the client for iOS and Android. Both clients call the API through `@rentflow/client`. Domain rules live in `@rentflow/shared`. HTTP calls, query keys, and React Query hooks live in `@rentflow/client`. Each app passes its base URL, access token, and 401 handler. Login and register store the access token. Explore reads the public vehicle catalog. Profile reads the current user, can edit the name, upload a license, and change the password. Clients create reservations, then contracts list signed rows, open PDFs, and sign approved ones. Signing shows rental terms from `GET /rental-terms` (admins edit them on web Settings). Settings are local (language, password, logout). Postgres and private file buckets live on Supabase.

```mermaid
flowchart LR
  Web["apps/web<br/>React admin"]
  Mobile["apps/mobile<br/>Expo client"]
  API["apps/api<br/>Fastify"]
  Client["@rentflow/client"]
  Shared["@rentflow/shared"]
  Database["@rentflow/database"]
  Postgres["Supabase Postgres"]
  Storage["Supabase Storage<br/>private buckets"]

  Web --> API
  Mobile --> API
  Web --> Client
  Client --> Shared
  Web --> Shared
  Mobile --> Shared
  API --> Shared
  API --> Database
  Database --> Postgres
  API --> Storage
```

Private buckets: `vehicles`, `documents`, `licenses`, `signatures`, `contracts`. The API stores the object and returns its own URL (`/api/v1/.../image`, `/document`, or `/pdf`).

## Design

Screen references live in `design/` and publish to [GitHub Pages](https://anotherdar.github.io/rentflow/). Open [`design/index.html`](design/index.html) for the back office and client app screens.

## Database

Money is integer cents. A vehicle is `DOP` or `USD`, and a reservation copies that currency. Deletes are restricted on every foreign key.

```mermaid
erDiagram
  users ||--o{ reservations : books
  vehicle_categories ||--o{ vehicles : classifies
  vehicles ||--o{ reservations : "is booked in"
  reservations ||--o| contracts : "is signed as"

  users {
    text id PK
    text email UK
    text password_hash
    text full_name
    text role "CLIENT or ADMIN"
    text phone
    text document_url
    text created_at
  }

  vehicle_categories {
    text id PK
    text name UK
    text description
    text status "ACTIVE or INACTIVE"
    text created_at
  }

  vehicles {
    text id PK
    text license_plate UK
    text category_id FK
    text brand
    text model
    int year
    int daily_rate
    text currency "DOP or USD"
    text status "AVAILABLE, RENTED, or MAINTENANCE"
    text image_url
    text created_at
  }

  reservations {
    text id PK
    text user_id FK
    text vehicle_id FK
    text start_date
    text end_date
    int total_cost
    text currency
    text status "PENDING, APPROVED, ACTIVE, COMPLETED, or CANCELLED"
    text created_at
  }

  contracts {
    text id PK
    text reservation_id UK
    text driver_license_base64
    text signature_base64
    text pdf_url
    text signed_at
  }

  rental_terms {
    text id PK
    text body
    text updated_at
  }
```

## API

Prefix is `/api/v1`. `GET /health` and `GET /docs` sit outside that prefix. Swagger is on for local development only. It is off in tests and in production.

CORS, rate limits, and response headers run before the route handler. `/health` is not counted. Allowed methods are `GET`, `HEAD`, `POST`, `PATCH`, and `DELETE`.

```mermaid
flowchart TD
  Origin["Origin header"] --> Mode{"CORS_ORIGIN"}
  Mode -->|"* outside production"| Open["Reflects the request origin"]
  Mode -->|listed origins| Listed["Access-Control-Allow-Origin"]
  Mode -->|"* or blank in production"| Boot["Process refuses to start"]
```

```mermaid
flowchart TD
  Request["Request from the connection IP"] --> Route{"Route"}
  Route -->|"GET /health"| Skip["Not counted"]
  Route -->|"POST /auth/login or /auth/register"| Auth["10 per minute each"]
  Route -->|other routes| Global["100 per minute, shared"]
  Auth -->|over cap| Limited["429 RATE_LIMITED"]
  Global -->|over cap| Limited
```

`TRUST_PROXY=true` counts the forwarded client IP. Leave it unset when the API is reached directly. The auth cap cannot exceed `RATE_LIMIT_MAX`.

Helmet sets `nosniff`, `X-Frame-Options: DENY`, and `Cross-Origin-Resource-Policy: cross-origin`. Content-Security-Policy stays off while Swagger is enabled.

Defaults: `RATE_LIMIT_MAX=100`, `RATE_LIMIT_WINDOW_MS=60000`, `AUTH_RATE_LIMIT_MAX=10`.

A protected route checks the bearer JWT (`sub`, `role`), then the role. A missing or bad token is `401`. The wrong role is `403`. A client reading another user's reservation or contract gets `404`.

```mermaid
flowchart TD
  Request["HTTP request"] --> Path{"Path"}
  Path -->|"GET /health"| Health["200"]
  Path -->|"/docs, local only"| Docs["Swagger"]
  Path -->|"/api/v1"| Gate{"JWT required?"}
  Gate -->|no| Handler["Route handler"]
  Gate -->|yes| Verify["Verify bearer token"]
  Verify -->|invalid| Denied["401"]
  Verify --> Role{"Role allowed?"}
  Role -->|no| Forbidden["403"]
  Role -->|yes| Handler
  Handler --> Postgres["Postgres"]
  Handler --> Files["Storage buckets"]
```

Public reads: `GET /vehicles`, `GET /vehicles/catalog`, `GET /vehicles/:id`, `GET /vehicles/:id/image`, `GET /vehicle-categories/active`. Catalog pages available vehicles (`page`, `pageSize` default 20, max 100) and searches brand, model, or category name.

Users, vehicles, categories, reservations, and contracts lists return the full array unless `page` or `pageSize` is sent. Either field returns `{ items, page, pageSize, total }`. `page` defaults to 1 and `pageSize` to 20, with a maximum of 100.

| Area         | Who                                                  | Routes                                                                                                       |
| ------------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Auth         | public                                               | `POST /auth/register`, `POST /auth/login`                                                                    |
| Profile      | signed in                                            | `GET/PATCH /users/me`, `PATCH /users/me/password`, `POST /users/me/document`                                 |
| Users        | `ADMIN`                                              | `GET/POST /users`, `GET/PATCH/DELETE /users/:id`, `GET /users/:id/document`                                  |
| Categories   | `ADMIN`                                              | `GET/POST /vehicle-categories`, `PATCH/DELETE /vehicle-categories/:id`                                       |
| Fleet writes | `ADMIN`                                              | `POST /vehicles`, `PATCH/DELETE /vehicles/:id`                                                               |
| Reservations | `CLIENT` creates; both list and get; `ADMIN` decides | `POST/GET /reservations`, `GET /reservations/:id`, `POST .../approve`, `POST .../reject`, `PATCH .../status` |
| Contracts    | `CLIENT` signs; both read                            | `POST/GET /contracts`, `GET /contracts/:id`, `GET /contracts/:id/pdf`                                        |
| Rental terms | signed in reads; `ADMIN` updates                     | `GET/PATCH /rental-terms`                                                                                    |

Login and register return `{ accessToken, user }`. The web app keeps that token as the session and sends the user to `/login` on `401`.

### Reservation

`POST /reservations` is `CLIENT` only. Dates come from `@rentflow/shared`: start is today or later in UTC, end is at least one UTC day after start, and `totalCost` is `dailyRate * days`. The vehicle must be `AVAILABLE`, and the range must not overlap a `PENDING`, `APPROVED`, or `ACTIVE` reservation for that vehicle. The row is stored as `PENDING` in the vehicle currency.

```mermaid
stateDiagram-v2
  [*] --> PENDING: CLIENT creates
  PENDING --> APPROVED: ADMIN approve
  PENDING --> CANCELLED: ADMIN reject
  APPROVED --> ACTIVE: ADMIN status
  APPROVED --> CANCELLED: ADMIN status
  ACTIVE --> COMPLETED: ADMIN status
  ACTIVE --> CANCELLED: ADMIN status
  COMPLETED --> [*]
  CANCELLED --> [*]
```

`POST /reservations/:id/approve` moves `PENDING` to `APPROVED`. `POST /reservations/:id/reject` cancels a `PENDING` reservation. `PATCH /reservations/:id/status` only accepts the edges above.

A contract exists only for an `APPROVED` reservation, and only one per reservation. `POST /contracts` is multipart: `reservationId`, a license file, and a signature image. The API renders a PDF, writes the license, signature, and PDF into storage, and saves the contract. `GET /contracts/:id/pdf` streams that PDF back to the owner or an admin. `rental_terms` is a singleton text body; signed-in users read it, admins update it, and the mobile sign screen replaces `{{dates}}` with the rental period.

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
- Mobile: Expo dev server on port 8081. Copy `apps/mobile/.env.example` to `apps/mobile/.env` and set `EXPO_PUBLIC_API_URL`. Do not hardcode the host in the app.

Copy `apps/api/.env.example` to `apps/api/.env` before running the API outside Docker. Set `CORS_ORIGIN` to the web origin before production. `DATABASE_URL` is the Supabase Postgres connection. Vehicle images, license documents, and contract files live in private Supabase Storage buckets. Money is integer cents in `DOP` or `USD`. A reservation copies the vehicle currency. Rental length is the number of UTC calendar days from `startDate` until `endDate`.

`pnpm db:seed` creates `admin@rentflow.local` / `Admin123!` plus sample vehicles.

Environment templates live in each app as `.env.example`. Do not commit real `.env` files.

## Docker

`docker-compose.yml` builds two images from the root `Dockerfile`. The mobile app is not included.

- `api` installs the workspace, builds `@rentflow/shared`, `@rentflow/database`, and `@rentflow/api`, then runs `node dist/server.js` on port 3001. The same stage also builds `@rentflow/client` before the web app. Compose passes `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` from your shell. `SEED_ON_START=true` seeds the admin and sample vehicles when the API starts.
- `web` builds `@rentflow/web` with `VITE_API_URL=http://localhost:3001` and nginx 1.30.8 serves `apps/web/dist`. That is the stable release with the CVE-2026-132779 fix. Routes that are not files fall back to `index.html`, without `alias`. The browser calls the API on the host, so that URL stays `http://localhost:3001`.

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
