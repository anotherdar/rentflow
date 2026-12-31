# Architecture

RentFlow is a TypeScript monorepo. The Fastify API owns writes. The web app is the agency office and the owner panel. The Expo app is the `CLIENT` product. Both UIs talk to the API through `@rentflow/client`. Domain rules live in `@rentflow/shared`. Persistence is Postgres and private Supabase buckets via `@rentflow/database` and the API object store.

This file is the single source for architecture diagrams. Setup and commands stay in [README.md](README.md). Agent facts stay in [AGENTS.md](AGENTS.md).

## Runtime

Apps talk to the API through `@rentflow/client`. Domain rules live in `@rentflow/shared`. Persistence is Postgres and private Storage via `@rentflow/database` and the API.

```mermaid
flowchart LR
  Web["apps/web<br/>React office"]
  Mobile["apps/mobile<br/>Expo CLIENT"]
  Client["@rentflow/client"]
  Shared["@rentflow/shared"]
  API["apps/api<br/>Fastify /api/v1"]
  Database["@rentflow/database"]
  Postgres["Supabase Postgres"]
  Storage["Supabase Storage"]

  Web --> Client
  Mobile --> Client
  Web --> Shared
  Mobile --> Shared
  Client --> Shared
  Client --> API
  API --> Shared
  API --> Database
  Database --> Postgres
  API --> Storage
```

## Package graph

Dependency direction only. Packages never import apps. `shared` does not import `client` or `database`.

```mermaid
flowchart TB
  subgraph packages
    config["packages/config"]
    shared["packages/shared"]
    database["packages/database"]
    client["packages/client"]
  end
  subgraph apps
    api["apps/api"]
    web["apps/web"]
    mobile["apps/mobile"]
  end

  shared --> config
  database --> config
  client --> shared
  api --> shared
  api --> database
  web --> shared
  web --> client
  mobile --> shared
  mobile --> client
```

Private buckets: `vehicles`, `documents`, `licenses`, `signatures`, `contracts`, `agencies`. The API compresses images, stores the objects, and serves them under `/api/v1/...` (`image`, `document`, `pdf`, `logo`).

---

## Database

Money is integer cents. A vehicle is `DOP` or `USD`, and a reservation copies that currency. Deletes are restricted on every foreign key.

```mermaid
erDiagram
  agencies ||--o{ users : "agency staff"
  agencies ||--o{ vehicle_categories : owns
  agencies ||--o{ vehicles : owns
  agencies ||--o{ reservations : owns
  agencies ||--o{ contracts : owns
  agencies ||--|| rental_terms : owns
  agencies ||--o{ agency_payments : "cash received"
  agencies ||--o{ vehicle_boosts : features
  agencies ||--o{ vehicle_deals : discounts
  agencies ||--o{ agency_campaigns : promotes
  users ||--o{ reservations : books
  vehicle_categories ||--o{ vehicles : classifies
  vehicles ||--o{ reservations : "is booked in"
  vehicles ||--o{ vehicle_boosts : "is featured in"
  vehicles ||--o{ vehicle_deals : "has a deal"
  reservations ||--o| contracts : "is signed as"
  agency_payments ||--o| vehicle_boosts : "pays for"
  agency_payments ||--o| agency_campaigns : "pays for"

  agencies {
    text id PK
    text name UK
    text slug UK
    text phone
    text email
    text address
    text city
    text hours
    text logo_url
    text status "ACTIVE or SUSPENDED"
    text plan "FREE FLEET or PLUS"
    text billing_cycle "MONTHLY SEMIANNUAL or YEARLY"
    text plan_ends_at
    int vehicle_cap
    text created_at
  }

  users {
    text id PK
    text email UK
    text password_hash
    text full_name
    text role "OWNER CLIENT AGENCY or STAFF"
    text agency_id FK
    text phone
    text document_url
    text privacy_accepted_at
    int token_version
    int failed_login_count
    text locked_until
    text suspended_at
    text created_at
  }

  vehicle_categories {
    text id PK
    text agency_id FK
    text name
    text description
    text status "ACTIVE or INACTIVE"
    text created_at
  }

  vehicles {
    text id PK
    text agency_id FK
    text license_plate
    text category_id FK
    text brand
    text model
    int year
    int daily_rate
    text currency "DOP or USD"
    text status "AVAILABLE, RENTED, INSPECTION, CLEANING, or MAINTENANCE"
    text image_url
    text created_at
  }

  reservations {
    text id PK
    text agency_id FK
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
    text agency_id FK
    text reservation_id UK
    text pdf_url
    text signed_at
  }

  rental_terms {
    text id PK
    text agency_id UK
    text body
    text updated_at
  }

  agency_payments {
    text id PK
    text agency_id FK
    int amount_cents
    text currency "DOP"
    text kind "PLAN BOOST CAMPAIGN or LATE_FEE"
    text paid_at
    text used_at
    text recorded_by FK
  }

  vehicle_boosts {
    text id PK
    text agency_id FK
    text vehicle_id FK
    text payment_id FK
    text starts_at
    text ends_at
  }

  vehicle_deals {
    text id PK
    text agency_id FK
    text vehicle_id FK
    int percent_off
    text starts_at
    text ends_at
  }

  agency_campaigns {
    text id PK
    text agency_id FK
    text payment_id FK
    text starts_at
    text ends_at
  }
```

Billing status is derived from `plan_ends_at`: current through that date, 7 UTC grace days, then past due. Catalog order is an active boost, then cars from an agency with an active campaign, then the current order.

---

## Boot

Loading `apps/api/src/app.ts` disables the Sharp cache. `buildApp` then loads config, migrates the DB, ensures storage buckets, and registers plugins and modules under `/api/v1`. Health is `GET /health` (no prefix). Swagger is `/docs` on local only.

```mermaid
flowchart TB
  load[load app.ts] --> sharp["sharp.cache false"]
  sharp --> start[buildApp]
  start --> config[loadConfig]
  config --> db[createDatabase + migrate]
  db --> store[ensureStorageBuckets / objectStore]
  store --> plugins[helmet cors rateLimit jwt multipart]
  plugins --> swagger{enableSwagger?}
  swagger -->|yes| docs[registerSwagger /docs]
  swagger -->|no| errors
  docs --> errors[error handler]
  errors --> health[GET /health]
  health --> v1["register modules @ /api/v1"]
```

## Edge

CORS, rate limits, and response headers run before the route handler. `/health` is not counted. Allowed methods are `GET`, `HEAD`, `POST`, `PATCH`, and `DELETE`. `TRUST_PROXY=true` counts the forwarded client IP. Defaults: `RATE_LIMIT_MAX=100`, `RATE_LIMIT_WINDOW_MS=60000`, `AUTH_RATE_LIMIT_MAX=10`. Production refuses blank or `*` `CORS_ORIGIN`.

## CORS

```mermaid
flowchart TD
  Origin["Origin header"] --> Mode{"CORS_ORIGIN"}
  Mode -->|"* outside production"| Open["Reflects the request origin"]
  Mode -->|listed origins| Listed["Access-Control-Allow-Origin"]
  Mode -->|"* or blank in production"| Boot["Process refuses to start"]
```

## Rate limit

```mermaid
flowchart TD
  Request["Request from the connection IP"] --> Route{"Route"}
  Route -->|"GET /health"| Skip["Not counted"]
  Route -->|"POST /auth/login or /auth/register"| Auth["10 per minute each"]
  Auth -->|"5 failed logins"| Lock["account locked 15 min"]
  Route -->|other routes| Global["100 per minute, shared"]
  Auth -->|over cap| Limited["429 RATE_LIMITED"]
  Global -->|over cap| Limited
```

## Request path

```mermaid
flowchart TD
  Request["HTTP request"] --> Path{"Path"}
  Path -->|"GET /health"| Health["200"]
  Path -->|"/docs, local only"| Docs["Swagger"]
  Path -->|"/api/v1"| Gate{"JWT required?"}
  Gate -->|no| Handler["Route handler"]
  Gate -->|"GET /vehicles/:id"| Optional{"Authorization header?"}
  Optional -->|no| Handler
  Optional -->|yes| Verify["Verify bearer token"]
  Gate -->|yes| Verify
  Verify -->|invalid| Denied["401"]
  Verify --> Live["Load user and tokenVersion"]
  Live -->|missing or stale| Denied
  Live -->|"optional get"| Handler
  Live -->|required| Role{"Role allowed?"}
  Role -->|no| Forbidden["403"]
  Role -->|yes| Handler
  Handler --> Postgres["Postgres"]
  Handler --> Upload{"Image upload?"}
  Upload -->|yes| Compress["Sharp compress<br/>reject HEIC"]
  Upload -->|no| Files["Storage buckets"]
  Compress --> Files
```

## Module pattern

Each domain under `apps/api/src/modules/<name>/` uses `routes.ts` + `service.ts` + `schemas.ts`. Routes call `requireRoles` or `authenticateOptional`, validate with TypeBox, and delegate to the service. Lists use `readPage` / `listBody` from `apps/api/src/pagination.ts`.

```mermaid
flowchart LR
  req[HTTP request] --> route[routes.ts]
  route --> auth["requireRoles / optional JWT"]
  auth --> schema[TypeBox schema]
  schema --> service[service.ts]
  service --> db["@rentflow/database"]
  service --> compress["Sharp on image writes"]
  compress --> objects[objectStore]
  service --> shared["@rentflow/shared rules"]
  service --> route
  route --> res["JSON / file"]
```

## Modules and access

| Area         | Paths (under `/api/v1`)                                                                           | Access                                            |
| ------------ | ------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Auth         | `POST /auth/register`, `POST /auth/register-agency`, `POST /auth/login`, `POST /auth/logout`      | Public login/register; logout signed in           |
| Agencies     | `GET /agencies`, `/:slug`, `/:slug/logo`, `GET/PATCH /agencies/me`, `PATCH /agencies/me/billing-cycle`, `POST /agencies/me/logo` | Public list/slug/logo; office profile and cycle |
| Deals        | `GET/POST /deals`, `PATCH/DELETE /deals/:id`                                                     | Agency office                                     |
| Owner billing | `POST/GET /owner/agencies/:id/payments`, `PATCH /owner/agencies/:id/plan`, boosts, campaigns     | `OWNER` or owner `STAFF`                          |
| Users        | `GET/PATCH /users/me`, `PATCH /users/me/password`, `GET /users/:id/document`, office `/users`, `GET /clients` | Signed in / office                                |
| Categories   | `GET /vehicle-categories/active`, office CRUD `/vehicle-categories`                               | Public active list; writes office                 |
| Vehicles     | `GET /vehicles`, `/catalog`, `/:id`, `/:id/image`; writes `POST/PATCH/DELETE`                     | List and writes office; catalog/image public; get is `{ id, brand, model, year, imageUrl, agencyId, agencySlug, agencyName }` without a token |
| Reservations | `POST /reservations`, list/get, `approve`, `reject`, `PATCH .../status`                           | `CLIENT` create; client and office read; office decide |
| Contracts    | `POST /contracts`, list/get, `GET .../pdf`                                                        | `CLIENT` sign; client and office read             |
| Rental terms | `GET /rental-terms`, `PATCH /rental-terms`                                                        | Office get own; `CLIENT` get `?agencyId=`; office patch |

Public catalog and agency reads do not need a token. Unauthenticated `GET /vehicles/:id` returns `{ id, brand, model, year, imageUrl, agencyId, agencySlug, agencyName }`. Wrong role is `403`. A client reading another user's reservation or contract gets `404`. Office staff reading another agency's row gets `404`. Production refuses blank or `*` `CORS_ORIGIN`.

## Auth

```mermaid
sequenceDiagram
  participant C as Client app
  participant A as API
  participant DB as Postgres

  C->>A: POST /auth/login, /auth/register, or /auth/register-agency
  A->>DB: verify or create user
  alt 5 failed logins or lock still active
    A-->>C: 401 INVALID_CREDENTIALS
  else ok
    A-->>C: { accessToken, user }
  end
  C->>A: Authorization Bearer accessToken
  A->>A: JWT, live user, tokenVersion, requireRoles
  alt role ok
    A-->>C: 200 handler result
  else missing/invalid token
    A-->>C: 401
  else wrong role
    A-->>C: 403
  end
```

## Reservation lifecycle

`PENDING`, `APPROVED`, and `ACTIVE` block the vehicle. Create is `CLIENT` only: vehicle must be `AVAILABLE`, dates must not overlap a blocking reservation. Cost and date rules live in `@rentflow/shared`. Currency is copied from the vehicle.

```mermaid
stateDiagram-v2
  [*] --> PENDING: POST /reservations CLIENT
  PENDING --> APPROVED: POST .../approve office
  PENDING --> CANCELLED: POST .../reject office
  APPROVED --> ACTIVE: PATCH .../status office after signed contract
  APPROVED --> CANCELLED: PATCH .../status office
  ACTIVE --> COMPLETED: PATCH .../status office
  ACTIVE --> CANCELLED: PATCH .../status office
```

`APPROVED` → `ACTIVE` requires a signed contract for that reservation (`409 CONTRACT_REQUIRED` otherwise). The web reservations detail hides Mark active until a contract exists.

## Contract creation

A contract exists only for an `APPROVED` reservation (one per reservation). `POST /contracts` is multipart: `reservationId`, license file, signature image. The API compresses the signature, then the license (PDF licenses skip Sharp and are rewritten after parse), writes the PDF with the signature, holds the license in `licenses`, and does not keep the signature file or base64 copies.

```mermaid
sequenceDiagram
  participant M as Mobile CLIENT
  participant A as API
  participant S as Storage
  participant DB as Postgres

  M->>A: GET /rental-terms
  A-->>M: terms body
  M->>M: HEIC to JPEG, license long side 1600
  M->>A: POST /contracts multipart
  A->>DB: load APPROVED reservation own row
  A->>A: compress signature, then license
  A->>A: render PDF
  A->>S: store license + PDF
  A->>DB: insert contract
  A-->>M: contract summary
  M->>A: GET /contracts/:id/pdf
  A->>S: read PDF
  A-->>M: PDF bytes
```

Held license: `GET /contracts/:id/license` streams `licenses/{contractId}` to the owner or office staff of that agency. Vehicle status change deletes the hold: `INSPECTION` → `CLEANING` drops the last signed contract license; next `AVAILABLE` drops any leftover hold. After that, the profile `documents` file is removed only if the user has no open rental and no other held license, across every agency.

## Stored files

Uploads stay capped at 10MB. The API detects type from the bytes. Vehicle photos become WebP, long side 1280. License images become JPEG, long side 1600. Signatures stay PNG or JPEG and shrink to the PDF box. Sign also stores the compressed license in `documents` keyed by user id while reuse needs it. `DELETE /vehicles/:id` also removes the `vehicles` object.

```mermaid
flowchart TD
  upload["Multipart image"] --> cap{"Within 10 MB?"}
  cap -->|no| tooBig["413 FILE_TOO_LARGE"]
  cap -->|yes| kind{"Field"}
  kind -->|vehicle image| vehicle["WebP 1280<br/>bucket vehicles"]
  kind -->|driverLicense| license{"PDF?"}
  license -->|yes| pdfLic["store as-is<br/>bucket licenses"]
  license -->|no| jpegLic["JPEG 1600<br/>bucket licenses"]
  kind -->|signature| signature["PNG or JPEG<br/>fit 220x90<br/>PDF only"]
```

---

## Web pages

Session gate → allowed pages. Detail flows stay under [Web session gate](#web-session-gate) and [Mobile session gate](#mobile-session-gate).

- `/` — redirects by token
- `/login`, `/register` — public
- `/terms`, `/privacy`, `/plans` — public terms, privacy, and agency plans
- `/dashboard`, `/vehicles`, `/categories`, `/reservations`, `/contracts`, `/clients`, `/users`, `/deals`, `/campaigns`, `/plan`, `/profile` — agency office. Past due replaces these with the paywall.
- `/owner`, `/owner/agencies`, `/owner/agencies/:id`, `/owner/users`, `/owner/users/:id`, `/profile` — owner panel
- `not-found`, `error-recovery` — entry fallbacks

## Web pages session gate

```mermaid
flowchart TB
  open["open /"] --> token{access token?}
  token -->|no| login["/login"]
  token -->|yes| me["GET /users/me"]
  login -->|login or register| me
  me -->|OWNER or owner STAFF| ownerHome["/owner"]
  me -->|AGENCY or agency STAFF| dash["/dashboard"]
  me -->|CLIENT| blocked["client blocked screen"]
  blocked -->|logout| login
  ownerHome --> ownerPages["/owner/agencies /owner/users /profile"]
  dash --> pages["/vehicles /categories /reservations<br/>/contracts /clients /users /deals<br/>/campaigns /plan /profile"]
  dash --> wall{PAST_DUE?}
  wall -->|yes| paywall["paywall"]
  ownerPages -->|401 or logout| login
  pages -->|401 or logout| login
```

## Mobile pages

- `/` — splash / session hydrate
- `(auth)`: `/onboarding`, `/login`, `/register`
- `/privacy`, `/terms` — WebView of the public web pages, signed in or out
- tabs: `/explore`, `/agencies`, `/contracts`, `/profile`, `/settings`
- stacks: `/vehicles/:id`, `/reservations/create`, `/agencies/:slug`, `/contracts/:id`, `/profile/password`
- `+not-found` — fallback

## Mobile pages session gate

```mermaid
flowchart TB
  splash["/"] --> hydrated{session hydrated?}
  hydrated --> token{hasToken?}
  token -->|no| auth["(auth)<br/>/onboarding /login /register"]
  token -->|yes| me["GET /users/me"]
  me -->|CLIENT| app["(app)"]
  me -->|OWNER AGENCY or STAFF| blocked["office blocked screen"]
  auth -->|login or register| me
  blocked -->|logout| auth
  app --> tabs["tabs: /explore /agencies /contracts /profile /settings"]
  app --> stacks["stacks: /vehicles/:id /reservations/create<br/>/agencies/:slug /contracts/:id /profile/password"]
  app -->|logout or 401| auth
```

---

## Web session gate

TanStack Router + TanStack Query. Feature UI in `apps/web/src/features/<name>`. Shared shell/UI in `apps/web/src/components`. Forms use react-hook-form and Zod. Locale key `rentflow.locale`. Session token via `apps/web/src/lib/session.ts`.

Login or agency register stores the access token for any role. `GET /users/me` then gates the web app: `OWNER` or owner `STAFF` reaches `/owner`, `AGENCY` or agency `STAFF` reaches the office shell, `CLIENT` stays on the blocked screen. Agency staff on `/owner` see a blocked screen. Owner staff on an office route go to `/owner`. `401` from `@rentflow/client` clears the token, clears the query cache, and navigates to `/login?reason=expired`.

```mermaid
sequenceDiagram
  participant U as Office
  participant W as Web
  participant API as API

  U->>W: open /
  alt no token
    W-->>U: redirect /login
  else token
    W-->>U: redirect /dashboard
  end
  U->>W: POST login via useLogin
  W->>API: POST /auth/login
  API-->>W: { accessToken, user }
  W->>W: setAccessToken
  W->>API: GET /users/me
  alt OWNER or owner STAFF
    W-->>U: /owner
  else AGENCY or agency STAFF
    W-->>U: /dashboard
  else CLIENT
    W-->>U: client blocked screen
  end
  Note over W,API: later 401 → clearSession + /login?reason=expired
```

## Web navigation

```mermaid
flowchart LR
  login[Login or register] --> me{GET /users/me}
  me -->|OWNER or owner STAFF| ownerDash[Owner dashboard]
  me -->|AGENCY or agency STAFF| dash[Dashboard]
  me -->|CLIENT| blocked[Client blocked screen]
  ownerDash --> ownerAgencies[Owner agencies]
  ownerDash --> ownerUsers[Owner users]
  ownerDash --> ownerProfile[Owner profile]
  dash --> fleet[Vehicles + Categories]
  dash --> people[Clients + Users]
  dash --> res[Reservations]
  res --> decide{approve / reject / status}
  decide --> contracts[Contracts inspect + PDF]
  dash --> profile[Profile + rental terms]
  ownerProfile --> legal["/terms /privacy"]
  profile --> legal
```

## Web reservation to contract

```mermaid
sequenceDiagram
  participant A as Office
  participant W as Web
  participant API as API

  A->>W: open /reservations
  W->>API: GET /reservations
  API-->>W: rows
  A->>W: approve or reject
  W->>API: POST /reservations/:id/approve or reject
  API-->>W: updated reservation
  A->>W: open /contracts
  W->>API: GET /contracts
  A->>W: open PDF
  W->>API: GET /contracts/:id/pdf
```

`/profile` edits the staff profile, agency contact fields, logo, and `PATCH /rental-terms`, and links to `/terms` and `/privacy`. Fleet writes go through vehicle and category mutations in `@rentflow/client`.

---

## Mobile session gate

Expo Router. `CLIENT` only. Token in session store + secure storage. `@rentflow/client` gets `EXPO_PUBLIC_API_URL`, `getToken`, and `onUnauthorized` → clear token and `router.replace('/login')`.

Tabs: Explore, Agencies, Contracts, Profile, Settings. Stack routes: vehicle detail, create reservation, agency profile, contract sign/PDF, password.

```mermaid
flowchart TB
  splash[index splash] --> ready{session hydrated}
  ready --> token{hasToken?}
  token -->|no| auth["(auth) onboarding / login / register"]
  token -->|yes| me["GET /users/me"]
  me -->|CLIENT| app["(app) tabs + stacks"]
  me -->|OWNER AGENCY or STAFF| blocked["office blocked screen"]
  auth -->|login or register success| me
  blocked -->|logout| auth
  app -->|logout or 401| auth
```

`routeAccess(hasToken)`: no token → `(app)` redirects to `/login`; token → `(auth)` redirects to `/explore`. A token then loads `GET /users/me`. `AGENCY` or `STAFF` stays on the blocked screen. Only `CLIENT` reaches the app routes.

## Explore and rent

```mermaid
sequenceDiagram
  participant U as Client
  participant M as Mobile
  participant API as API

  U->>M: Explore tab
  M->>API: GET /vehicle-categories/active
  M->>API: GET /vehicles/catalog pageSize 12
  API-->>M: items + total
  U->>M: search or category filter
  M->>API: catalog q / category name
  U->>M: Agencies tab
  M->>API: GET /agencies
  U->>M: open agency or vehicle
  M->>API: GET /agencies/:slug or GET /vehicles/:id
  U->>M: pick dates create reservation
  M->>API: POST /reservations
  API-->>M: PENDING reservation
```

## Mobile contracts

Contracts screen joins `GET /contracts` with `GET /reservations`:

- `PENDING` → waiting (no sign)
- `APPROVED` without contract → Sign
- signed → open PDF

```mermaid
sequenceDiagram
  participant U as Client
  participant M as Mobile
  participant API as API

  U->>M: Contracts tab
  M->>API: GET /contracts
  M->>API: GET /reservations
  M->>M: buildContractRows
  alt PENDING
    M-->>U: waiting
  else APPROVED unsigned
    U->>M: Sign
    M->>API: GET /rental-terms?agencyId=
    U->>M: license + signature
    M->>M: HEIC to JPEG, license long side 1600
    M->>API: POST /contracts multipart
    API-->>M: contract
  else signed
    U->>M: open PDF
    M->>API: GET /contracts/:id/pdf
  end
```

## Profile

```mermaid
flowchart LR
  profile[Profile tab] --> me[GET /users/me]
  me --> name[PATCH /users/me]
```

## Settings

```mermaid
flowchart LR
  settings[Settings tab] --> lang[local locale sheet]
  settings --> password[PATCH /users/me/password]
  settings --> privacy["/privacy WebView"]
  settings --> terms["/terms WebView"]
  settings --> close["DELETE /users/me"]
  settings --> logout["POST /auth/logout → clear token → /login"]
```

Language stays local. Logout calls the API, then clears the token. Terms and privacy load the public web pages in a WebView. Account close is blocked while a rental is open or a license is held.

## i18n

Spanish is the default. English is the other locale. Web stores the choice in `localStorage` as `rentflow.locale`. Mobile keeps it in the session store for the current run. Legal WebViews pass `lang` so the public pages match the app language.

```mermaid
flowchart TB
  webSwitch["Web language switch"] --> webStore["localStorage rentflow.locale"]
  webStore --> webI18n["web i18next"]
  webI18n --> webCopy["apps/web locales es / en"]
  webI18n --> htmlLang["document lang + title"]

  mobileSheet["Mobile language sheet"] --> session["session store locale"]
  session --> mobileI18n["mobile i18next"]
  mobileI18n --> mobileCopy["apps/mobile locales es / en"]
  session --> legal["/terms /privacy WebView embed=1 lang"]
  legal --> webLegal["public web legal page"]
  webLegal --> webI18n
```
