# RentFlow API specification

The HTTP API in `apps/api` is the only writer for users, fleet, reservations, and contracts. The admin web app and the client app call it. Domain enums, date rules, and cost math live in `@rentflow/shared`. The Postgres schema lives in `@rentflow/database`. This document describes the behavior those packages implement.

Base URL locally: `http://localhost:3001`. Resource routes use the prefix `/api/v1`. `GET /health` and `GET /docs` sit outside that prefix.

## Architecture

Clients never talk to Postgres or Storage. The API stores objects with the Supabase service role and serves them on its own routes. A row’s `imageUrl`, `documentUrl`, or `pdfUrl` is an API path, not a Storage URL.

```mermaid
flowchart LR
  Web["apps/web<br/>ADMIN"] --> API["apps/api<br/>Fastify"]
  Mobile["apps/mobile<br/>CLIENT"] --> API
  API --> Shared["@rentflow/shared<br/>enums, dates, cost"]
  API --> DB["@rentflow/database<br/>Drizzle"]
  DB --> Postgres["Supabase Postgres"]
  API --> Storage["Private buckets<br/>service role"]
```

```mermaid
flowchart LR
  subgraph modules ["apps/api/src/modules"]
    auth["auth"]
    users["users"]
    categories["vehicle-categories"]
    vehicles["vehicles"]
    reservations["reservations"]
    contracts["contracts"]
    media["media"]
  end
  auth --> users
  categories --> vehicles
  vehicles --> reservations
  reservations --> contracts
  vehicles --> media
  users --> media
  contracts --> media
```

Each feature module owns its routes and its service. Routes validate and authorize. Services own the rules and the queries.

```mermaid
flowchart LR
  route["Route<br/>schema and role"] --> service["Service<br/>rules and SQL"]
  service --> pg["Postgres"]
  service --> store["Object store"]
```

### Boot

`postgres` pool max is 10 and `prepare` is false so the Supabase pooler works. Logs redact `Authorization`.

```mermaid
flowchart TD
  env["server.ts loads apps/api/.env"] --> build["buildApp"]
  build --> url{"DATABASE_URL"}
  url -->|":memory:"| pglite["PGlite for tests"]
  url -->|postgres URL| pg["postgres.js"]
  pglite --> migrate["Apply Drizzle migrations"]
  pg --> migrate
  migrate --> injected{"Object store injected?"}
  injected -->|yes| plugins
  injected -->|no| buckets["Create or update 5 private buckets<br/>10 MB limit"]
  buckets --> plugins["Helmet, CORS, rate limit, JWT, multipart"]
  plugins --> docs{"Swagger enabled?"}
  docs -->|local| swagger["Register /docs<br/>CSP off"]
  docs -->|production or test| skip["Skip /docs"]
  swagger --> routes
  skip --> routes["Error handler, /health, /api/v1"]
  routes --> seed{"SEED_ON_START=true?"}
  seed -->|yes| data["Seed admin and sample vehicles"]
  seed -->|no| listen["Listen on HOST:PORT"]
  data --> listen
  listen --> stop["SIGINT or SIGTERM closes the pool"]
```

```mermaid
flowchart TD
  cfg["loadConfig"] --> prod{"NODE_ENV is production?"}
  prod -->|yes| secret{"JWT_SECRET is dev-only-change-me?"}
  secret -->|yes| exit["Refuse to start"]
  secret -->|no| origin{"CORS_ORIGIN blank or *?"}
  origin -->|yes| exit
  origin -->|no| off["Swagger off"]
  prod -->|no| dev{"CORS_ORIGIN is *?"}
  dev -->|yes| reflect["Reflect the request origin"]
  dev -->|no| listed["Allow the comma-separated list"]
  reflect --> sw{"test, or ENABLE_SWAGGER=false?"}
  listed --> sw
  sw -->|yes| off
  sw -->|no| on["Swagger on"]
```

`TRUST_PROXY=true` rates by the forwarded client IP. Leave it unset when the process is reached directly.

## Decisions

### Roles

```mermaid
flowchart TD
  register["POST /auth/register"] --> client["Always CLIENT"]
  admin["ADMIN POST /users"] --> either["CLIENT or ADMIN"]
  client --> book["Books and signs contracts"]
  either --> office["ADMIN manages users, categories, fleet,<br/>and reservation status"]
  web["apps/web"] --> office
```

### Session

The token payload is `{ sub, role }`. It expires in `JWT_EXPIRES_IN` seconds (default 86400, max 30 days). `requireRoles` uses the role on the token. It does not re-read the user row. Password hashes never leave the server. Passwords are Argon2id.

```mermaid
sequenceDiagram
  participant C as Client
  participant A as API
  C->>A: POST /auth/login or /auth/register
  A->>A: Argon2id check or hash
  A-->>C: 200 or 201 accessToken and user
  C->>A: Authorization Bearer
  A->>A: jwtVerify then requireRoles
```

### Other people’s rows

`403` is only the wrong role on a route. A client who names another user’s reservation, contract, or document gets the same `404` as a missing row.

```mermaid
flowchart TD
  req["Protected request"] --> token{"Bearer token valid?"}
  token -->|no| denied["401 UNAUTHORIZED"]
  token -->|yes| role{"Role allowed on this route?"}
  role -->|no| forbidden["403 FORBIDDEN"]
  role -->|yes| row{"ADMIN, or the row belongs to sub?"}
  row -->|no row| missing["404 NOT_FOUND"]
  row -->|someone else's row| missing
  row -->|yes| ok["Handler"]
```

### Money

`dailyRate` and `totalCost` are positive integers of cents. The client does not send a price. A later edit of the vehicle rate or currency does not change the reservation.

```mermaid
flowchart LR
  vehicle["Vehicle<br/>dailyRate cents<br/>DOP or USD"] --> copy["Copy currency onto the reservation"]
  days["UTC calendar days"] --> cost["totalCost = dailyRate × days"]
  copy --> cost
```

### Dates

`startDate` and `endDate` are `YYYY-MM-DD`. Length is the number of UTC midnights between them. The overlap test is half-open, so a rental that ends on a day does not block one that starts that day.

```mermaid
flowchart TD
  dates["startDate and endDate"] --> parse{"Both real UTC dates?"}
  parse -->|no| invalid["400 VALIDATION_ERROR"]
  parse -->|yes| past{"start >= UTC today?"}
  past -->|no| pastErr["400 start is in the past"]
  past -->|yes| span{"end is at least 1 day after start?"}
  span -->|no| invalid
  span -->|yes| hit{"A PENDING, APPROVED, or ACTIVE row<br/>has start &lt; requested end<br/>and end &gt; requested start?"}
  hit -->|yes| overlap["409 RESERVATION_OVERLAP"]
  hit -->|no| free["Range is free"]
```

### Fleet status and reservation status

Creating a reservation requires `AVAILABLE`, then stores `PENDING`. Approving, activating, or completing a reservation does not change `vehicles.status`. An admin sets `RENTED` or `MAINTENANCE` on the vehicle.

```mermaid
stateDiagram-v2
  [*] --> AVAILABLE: create default
  AVAILABLE --> RENTED: ADMIN patch
  AVAILABLE --> MAINTENANCE: ADMIN patch
  RENTED --> AVAILABLE: ADMIN patch
  RENTED --> MAINTENANCE: ADMIN patch
  MAINTENANCE --> AVAILABLE: ADMIN patch
  MAINTENANCE --> RENTED: ADMIN patch
```

```mermaid
flowchart LR
  PENDING["PENDING"] --> block["Blocks the date range"]
  APPROVED["APPROVED"] --> block
  ACTIVE["ACTIVE"] --> block
  COMPLETED["COMPLETED"] --> open["Does not block"]
  CANCELLED["CANCELLED"] --> open
```

### Categories

Names are unique case-insensitively, 1–80 characters. Description is at most 240. A vehicle may stay on a category that later becomes `INACTIVE`.

```mermaid
stateDiagram-v2
  [*] --> ACTIVE: create default
  ACTIVE --> INACTIVE: ADMIN patch
  INACTIVE --> ACTIVE: ADMIN patch
```

```mermaid
flowchart TD
  assign["Set vehicle categoryId"] --> found{"Category exists?"}
  found -->|no| missing["400 Category not found"]
  found -->|yes| live{"ACTIVE, or already this vehicle's category?"}
  live -->|no| inactive["400 Category is inactive"]
  live -->|yes| saved["Save"]
  remove["DELETE /vehicle-categories/:id"] --> used{"Any vehicle uses it?"}
  used -->|yes| inUse["409 CATEGORY_IN_USE"]
  used -->|no| gone["204"]
```

### Deletes

Every foreign key uses `ON DELETE RESTRICT`. There is no route that deletes a reservation or a contract. `DELETE /users/me` is `CLIENT` only. It anonymizes the row when no rental is open and no license is held; otherwise `409 ACCOUNT_IN_USE`.

```mermaid
flowchart TD
  user["DELETE /users/:id"] --> self{"id is the caller?"}
  self -->|yes| selfErr["409 CANNOT_DELETE_SELF"]
  self -->|no| userFk{"User has reservations?"}
  userFk -->|yes| userInUse["409 USER_IN_USE"]
  userFk -->|no| userOk["204 and remove the document object"]
  vehicle["DELETE /vehicles/:id"] --> vehicleFk{"Vehicle has reservations?"}
  vehicleFk -->|yes| vehicleInUse["409 VEHICLE_IN_USE"]
  vehicleFk -->|no| vehicleOk["204 and remove the vehicles object"]
```

### Files

Buckets `vehicles`, `documents`, `licenses`, `signatures`, and `contracts` are private. Multipart allows 2 files and 8 fields. Vehicle and document objects are keyed by the entity id. Contract PDF and held license objects are keyed by the contract id. Sign writes the PDF and the `licenses` object. The signature file is not kept after the PDF is saved. License and signature base64 are not stored on the contract row.

```mermaid
flowchart TD
  file["Upload"] --> size{"Body within 10 MB?"}
  size -->|no| big["413 FILE_TOO_LARGE"]
  size -->|yes| kind{"Field"}
  kind -->|image or document| img["Detect bytes, reject HEIC<br/>vehicle WebP long side 1280<br/>license JPEG long side 1600<br/>bucket vehicles or documents<br/>key = entity id"]
  kind -->|driverLicense| lic["PNG, JPEG, WEBP, or PDF<br/>images become JPEG long side 1600<br/>PDF stored as-is<br/>bucket licenses<br/>key = contract id"]
  kind -->|signature| sig["PNG or JPEG<br/>fit PDF box 220x90<br/>bucket signatures<br/>key = contract id"]
  kind -->|rendered PDF| pdf["bucket contracts<br/>key = contractId.pdf"]
```

```mermaid
sequenceDiagram
  participant A as API
  participant S as Storage
  participant P as Postgres
  A->>A: Render one-page PDF
  A->>S: Put PDF, license, signature
  A->>P: Insert contract
  alt insert fails
    A->>S: Delete those three objects
  else insert succeeds
    P-->>A: row with pdfUrl /api/v1/contracts/:id/pdf
  end
```

## Request pipeline

```mermaid
flowchart TD
  req["Request"] --> helmet["Helmet<br/>nosniff, X-Frame-Options DENY,<br/>CORP cross-origin"]
  helmet --> cors["CORS<br/>GET, HEAD, POST, PATCH, DELETE"]
  cors --> limit["Rate limit"]
  limit --> schema["Route schema<br/>unknown JSON fields stripped"]
  schema --> gate{"JWT required?"}
  gate -->|no| service["Service"]
  gate -->|yes| verify["jwtVerify, then role"]
  verify --> service
  service --> out["JSON, file bytes, or error body"]
```

Content-Security-Policy stays off while Swagger is on, so `/docs` can load.

```mermaid
flowchart TD
  ip["Request from the connection IP"] --> path{"Route"}
  path -->|"GET /health"| skip["Not counted"]
  path -->|"POST /auth/login or /auth/register"| auth["10 per window<br/>capped by the global max"]
  path -->|other| global["100 per window"]
  auth -->|over cap| limited["429 RATE_LIMITED<br/>Too many requests"]
  global -->|over cap| limited
```

Default window is 60 seconds (`RATE_LIMIT_WINDOW_MS`). `GET /health` is excluded.

### Who can call what

```mermaid
flowchart LR
  public["No token"] --> health["GET /health"]
  public --> docs["GET /docs when enabled"]
  public --> authn["POST /auth/register<br/>POST /auth/login"]
  public --> fleetRead["GET /vehicles/:id<br/>GET /vehicles/:id/image"]
  admin --> fleetList["GET /vehicles"]
  token["Any valid token"] --> me["GET and PATCH /users/me<br/>PATCH /users/me/password<br/>POST /users/me/document"]
  client["CLIENT"] --> book["POST /reservations<br/>POST /contracts"]
  both["CLIENT or ADMIN"] --> readOwn["GET reservations and contracts<br/>client is scoped to self"]
  admin["ADMIN"] --> manage["Users, categories, fleet writes,<br/>approve, reject, status"]
```

### Errors

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": []
  }
}
```

`details` is present for schema failures and omitted otherwise. Unknown routes return `404 NOT_FOUND` / `Route not found`. A 500 is logged, and the client sees `INTERNAL_ERROR` / `Internal server error`.

```mermaid
flowchart TD
  err["Thrown error"] --> app{"AppError?"}
  app -->|yes| body["status, code, and message from the error"]
  app -->|no| schema{"Fastify validation error?"}
  schema -->|yes| v400["400 VALIDATION_ERROR<br/>details = validation"]
  schema -->|no| status{"statusCode"}
  status -->|401| u["401 UNAUTHORIZED"]
  status -->|413| big["413 FILE_TOO_LARGE"]
  status -->|429| rate["429 RATE_LIMITED"]
  status -->|other 4xx| bad["that status, code BAD_REQUEST"]
  status -->|else| internal["500 INTERNAL_ERROR<br/>log the cause"]
```

```mermaid
flowchart LR
  subgraph s400 ["400"]
    validation["VALIDATION_ERROR<br/>body, query, dates, file type"]
    badPassword["INVALID_CREDENTIALS<br/>current password is wrong"]
  end
  subgraph s401 ["401"]
    unauth["UNAUTHORIZED<br/>no usable token"]
    login["INVALID_CREDENTIALS<br/>bad login"]
  end
  subgraph s403 ["403"]
    forbidden["FORBIDDEN<br/>wrong role"]
  end
  subgraph s404 ["404"]
    missing["NOT_FOUND<br/>missing, or hidden from this client"]
  end
  subgraph s409 ["409"]
    email["EMAIL_IN_USE"]
    plate["LICENSE_PLATE_IN_USE"]
    catName["CATEGORY_NAME_IN_USE"]
    catUse["CATEGORY_IN_USE"]
    userUse["USER_IN_USE"]
    self["CANNOT_DELETE_SELF"]
    vehicleUse["VEHICLE_IN_USE"]
    unavailable["VEHICLE_UNAVAILABLE"]
    overlap["RESERVATION_OVERLAP"]
    edge["INVALID_STATUS_TRANSITION"]
    notPending["RESERVATION_NOT_PENDING"]
    notApproved["RESERVATION_NOT_APPROVED"]
    exists["CONTRACT_EXISTS"]
  end
  subgraph s413 ["413"]
    large["FILE_TOO_LARGE"]
  end
  subgraph s429 ["429"]
    limited["RATE_LIMITED"]
  end
  subgraph s500 ["500"]
    internal["INTERNAL_ERROR"]
  end
```

Plates are compared after trim and uppercase. Category names are compared case-insensitively. `VEHICLE_UNAVAILABLE` means the vehicle exists and is not `AVAILABLE`.

### Identifiers and time

Ids are UUID strings generated by the API. `createdAt` and `signedAt` are ISO-8601 timestamps from `new Date().toISOString()`. Reservation dates stay `YYYY-MM-DD`.

## Data model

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
    text privacy_accepted_at
    text created_at
  }

  vehicle_categories {
    text id PK
    text name "unique on lower name"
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
    int year "1980 to 2100"
    int daily_rate
    text currency "DOP or USD"
    text status "AVAILABLE RENTED MAINTENANCE"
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
    text status
    text created_at
  }

  contracts {
    text id PK
    text reservation_id UK
    text pdf_url
    text signed_at
  }
```

```mermaid
flowchart TD
  lists["List order"] --> newest["users, vehicles, reservations<br/>createdAt descending"]
  lists --> name["categories<br/>name ascending, plus vehicleCount"]
  lists --> signed["contracts<br/>signedAt descending, no base64"]
  one["GET one reservation"] --> embed["embeds vehicle licensePlate, brand, model, dailyRate"]
  user["PublicUser"] --> fields["id, fullName, email, role, phone, documentUrl, createdAt"]
```

## Flows

### Register and sign in

`fullName` is 1–200 after trim. `email` is at most 254 characters and must contain `@` and a dot in the domain. It is stored lowercased. `phone` is 1–32 when sent. Register and admin-create passwords are 8–128 characters. Login accepts 1–128. Register requires `privacyAccepted: true` and stores `privacyAcceptedAt`.

```mermaid
sequenceDiagram
  participant C as Client
  participant A as API
  C->>A: POST /auth/register fullName, email, password, phone?, privacyAccepted
  alt email already stored
    A-->>C: 409 EMAIL_IN_USE
  else created as CLIENT
    A-->>C: 201 accessToken and user
  end
  C->>A: POST /auth/login email, password
  alt unknown email or bad password
    A-->>C: 401 INVALID_CREDENTIALS
  else match
    A-->>C: 200 accessToken and user
  end
  C->>A: GET /users/me Bearer
  A-->>C: 200 user for sub
```

```mermaid
sequenceDiagram
  participant C as Client
  participant A as API
  C->>A: PATCH /users/me/password currentPassword, newPassword
  alt current password does not match
    A-->>C: 400 INVALID_CREDENTIALS
  else match
    A->>A: store a new Argon2id hash
    A-->>C: 204 empty
  end
```

### Book, approve, hand over, sign

```mermaid
sequenceDiagram
  participant C as CLIENT
  participant A as API
  participant M as ADMIN
  C->>A: POST /reservations
  Note over A: vehicle AVAILABLE, no overlap,<br/>PENDING, cost and currency set
  A-->>C: 201
  M->>A: POST /reservations/:id/approve
  A-->>M: APPROVED
  C->>A: POST /contracts license and signature
  A-->>C: 201 PDF stored, one contract
  M->>A: PATCH /reservations/:id/status ACTIVE
  A-->>M: ACTIVE
  M->>A: PATCH /reservations/:id/status COMPLETED
  A-->>M: COMPLETED
```

```mermaid
stateDiagram-v2
  [*] --> PENDING: CLIENT POST /reservations
  PENDING --> APPROVED: ADMIN POST /approve
  PENDING --> CANCELLED: ADMIN POST /reject
  APPROVED --> ACTIVE: ADMIN PATCH status
  APPROVED --> CANCELLED: ADMIN PATCH status
  ACTIVE --> COMPLETED: ADMIN PATCH status
  ACTIVE --> CANCELLED: ADMIN PATCH status
  COMPLETED --> [*]
  CANCELLED --> [*]
```

`COMPLETED` and `CANCELLED` are terminal. The status body only accepts `ACTIVE`, `COMPLETED`, or `CANCELLED`. Approve and reject are the only way in or out of `PENDING`. Any other edge is `409 INVALID_STATUS_TRANSITION`. Reject on a non-pending row is `409 RESERVATION_NOT_PENDING`.

Create runs inside one transaction:

```mermaid
flowchart TD
  post["CLIENT POST /reservations<br/>vehicleId, startDate, endDate"] --> dates["validateReservationDates against UTC today"]
  dates -->|fail| bad["400 VALIDATION_ERROR"]
  dates -->|ok| tx["Begin transaction"]
  tx --> vehicle{"Vehicle row?"}
  vehicle -->|missing| nf["404 NOT_FOUND"]
  vehicle -->|not AVAILABLE| un["409 VEHICLE_UNAVAILABLE"]
  vehicle -->|AVAILABLE| clash{"Blocking reservation overlaps?"}
  clash -->|yes| over["409 RESERVATION_OVERLAP"]
  clash -->|no| insert["Insert PENDING<br/>totalCost = dailyRate × days<br/>currency copied from the vehicle"]
  insert --> created["201 Reservation"]
```

```mermaid
flowchart TD
  list["GET /reservations"] --> who{"Role"}
  who -->|CLIENT| own["Only rows for sub<br/>query userId is ignored"]
  who -->|ADMIN| all["All rows<br/>optional userId and status"]
  one["GET /reservations/:id"] --> owner{"ADMIN or userId = sub?"}
  owner -->|no| hidden["404 NOT_FOUND"]
  owner -->|yes| row["200 Reservation"]
```

### Sign a contract

`POST /api/v1/contracts` is `CLIENT` only and `multipart/form-data`.

```mermaid
flowchart TD
  form["Multipart body"] --> id{"reservationId present?"}
  id -->|no| invalid["400 VALIDATION_ERROR"]
  id -->|yes| license{"driverLicense is PNG, JPEG, WEBP, or PDF?"}
  license -->|no| invalid
  license -->|yes| sign{"signature is PNG or JPEG?"}
  sign -->|no| invalid
  sign -->|yes| ready["Upload accepted"]
```

```mermaid
sequenceDiagram
  participant C as CLIENT
  participant A as API
  participant P as Postgres
  C->>A: reservationId, driverLicense, signature
  A->>P: load reservation, user, vehicle
  alt not the caller's reservation
    A-->>C: 404 NOT_FOUND
  else status is not APPROVED
    A-->>C: 409 RESERVATION_NOT_APPROVED
  else a contract row already exists
    A-->>C: 409 CONTRACT_EXISTS
  else approved and unsigned
    Note over A,P: compress signature, then license; PDF licenses skip Sharp and are rewritten after parse
    Note over A,P: status is checked again inside the insert transaction
    A-->>C: 201 full contract, both base64 fields
  end
```

List items are `{ id, reservationId, pdfUrl, signedAt }`. `GET /contracts/:id` returns the full row to the owner or an admin. `GET /contracts/:id/pdf` streams `application/pdf` inline as `{id}.pdf`.

```mermaid
flowchart TD
  list["GET /contracts"] --> who{"Role"}
  who -->|CLIENT| own["Rows whose reservation.userId is sub"]
  who -->|ADMIN| all["Every contract"]
  own --> filter{"reservationId query set?"}
  all --> filter
  filter -->|yes| match["Keep that reservation only"]
  filter -->|no| send["200 summaries"]
  match --> send
```

### Fleet and documents

Plates are trimmed and stored uppercase. Currency is required on create (`DOP` or `USD`). Writes accept JSON or multipart.

```mermaid
sequenceDiagram
  participant M as ADMIN
  participant A as API
  participant S as Storage
  M->>A: POST /vehicle-categories
  A-->>M: 201 ACTIVE
  M->>A: POST /vehicles JSON or multipart image
  alt image stored
    A->>A: compress to WebP
    A->>S: put bucket vehicles, key = id
    A-->>M: 201 imageUrl = /api/v1/vehicles/:id/image
  else upload fails after insert
    A->>A: delete the new vehicle row
    A-->>M: error
  end
```

```mermaid
flowchart TD
  read["GET /vehicles/:id/image"] --> row{"Vehicle exists?"}
  row -->|no| missing["404 NOT_FOUND"]
  row -->|yes| object{"Object in bucket vehicles?"}
  object -->|no| missingImg["404 Image not found"]
  object -->|yes| bytes["200 bytes, stored content type"]
  query["GET /vehicles?status="] --> filter["AVAILABLE, RENTED, or MAINTENANCE<br/>omit status to return all"]
```

`POST /users/me/document` (field `document`) sets `documentUrl` to `/api/v1/users/:id/document`. `GET /users/:id/document` returns the file to that user or an admin. Anyone else, or a user with no document, gets `404`.

Admin user create and update accept JSON or multipart. Multipart update treats a blank `password` as “keep the current hash”. JSON update omits `password` to keep it.

```mermaid
flowchart TD
  write["ADMIN POST or PATCH /users"] --> shape{"Content type"}
  shape -->|JSON| json["CreateUser or UpdateUser schema"]
  shape -->|multipart| form["fullName, email, password, phone, role<br/>optional document file"]
  form --> blank{"PATCH and password blank?"}
  blank -->|yes| keep["Keep the current hash"]
  blank -->|no| hash["Argon2id the new password"]
  json --> save["Save user"]
  keep --> save
  hash --> save
  form --> file{"document file sent?"}
  file -->|yes| store["Bucket documents, key = user id"]
  store --> save
```

## Endpoints

Paths in the diagrams below are under `/api/v1`, except `/health` and `/docs`.

### Health and docs

```mermaid
flowchart TD
  health["GET /health public"] --> ping{"select 1 succeeds?"}
  ping -->|yes| ok["200 status ok"]
  ping -->|no| down["503 status error"]
  docs["GET /docs public"] --> enabled{"Swagger enabled?"}
  enabled -->|yes| ui["Swagger UI"]
  enabled -->|no| absent["Route absent in production and tests"]
```

### Auth

```mermaid
flowchart LR
  register["POST /auth/register<br/>fullName, email, password, phone?, privacyAccepted"] --> created["201 accessToken, user"]
  login["POST /auth/login<br/>email, password"] --> session["200 accessToken, user"]
```

### Users

```mermaid
flowchart TD
  any["Any valid token"] --> me["GET /users/me → 200 PublicUser"]
  any --> patchMe["PATCH /users/me fullName → 200"]
  any --> password["PATCH /users/me/password → 204"]
  any --> upload["POST /users/me/document → 200"]
  clientClose["CLIENT"] --> closeMe["DELETE /users/me → 204 or 409 ACCOUNT_IN_USE"]
  owner["Owner or ADMIN"] --> document["GET /users/:id/document → bytes or 404"]
  admin["ADMIN"] --> list["GET /users → 200 PublicUser array"]
  admin --> one["GET /users/:id → 200"]
  admin --> create["POST /users → 201"]
  admin --> update["PATCH /users/:id → 200"]
  admin --> remove["DELETE /users/:id → 204"]
```

Admin create body: `{ fullName, email, password, phone?, role }` where `role` is `CLIENT` or `ADMIN`. `phone` may be a string or `null`. Admin patch fields are all optional. Multipart uses the same names plus optional `document`.

### Categories

`ADMIN` only.

```mermaid
flowchart LR
  list["GET /vehicle-categories → 200 with vehicleCount"]
  create["POST name, description?, status? → 201<br/>status defaults to ACTIVE<br/>description defaults to empty"]
  update["PATCH /:id name?, description?, status? → 200"]
  remove["DELETE /:id → 204"]
```

### Vehicles

```mermaid
flowchart TD
  public["No token"] --> one["GET /vehicles/:id → 200"]
  public --> image["GET /vehicles/:id/image → bytes or 404"]
  admin["ADMIN"] --> list["GET /vehicles → 200<br/>optional status"]
  admin --> create["POST /vehicles → 201"]
  admin --> update["PATCH /vehicles/:id → 200"]
  admin --> remove["DELETE /vehicles/:id → 204"]
```

Create body:

```json
{
  "licensePlate": "A123456",
  "brand": "Toyota",
  "model": "Corolla",
  "year": 2022,
  "dailyRate": 4500,
  "currency": "DOP",
  "status": "AVAILABLE",
  "categoryId": "<uuid>",
  "imageUrl": null
}
```

`status` and `imageUrl` are optional on create. `licensePlate`, `brand`, and `model` are 1–32, 1–80, and 1–80. `dailyRate` is a positive integer of cents. Patch fields are the same set, all optional. Multipart adds optional file `image`.

`Vehicle` is `{ id, licensePlate, brand, model, year, dailyRate, currency, status, categoryId, imageUrl, createdAt }`.

### Reservations

```mermaid
flowchart TD
  client["CLIENT"] --> create["POST /reservations → 201"]
  both["CLIENT or ADMIN"] --> list["GET /reservations → 200"]
  both --> one["GET /reservations/:id → 200 or 404"]
  admin["ADMIN"] --> approve["POST /reservations/:id/approve → 200"]
  admin --> reject["POST /reservations/:id/reject → 200"]
  admin --> status["PATCH /reservations/:id/status → 200"]
```

Create body is `{ vehicleId, startDate, endDate }`. There is no price field. List query `status` is optional. `userId` is optional and honored for `ADMIN` only. Status body is `{ "status": "ACTIVE" | "COMPLETED" | "CANCELLED" }`.

### Contracts

```mermaid
flowchart TD
  client["CLIENT"] --> create["POST /contracts → 201 summary"]
  both["CLIENT or ADMIN"] --> list["GET /contracts → 200 summaries<br/>optional reservationId"]
  both --> one["GET /contracts/:id → 200 summary or 404"]
  both --> pdf["GET /contracts/:id/pdf → 200 application/pdf"]
  both --> license["GET /contracts/:id/license → 200 bytes or 404"]
```

Contract summary is `{ id, reservationId, pdfUrl, signedAt }`. `pdfUrl` is `/api/v1/contracts/:id/pdf`. The held license is `/api/v1/contracts/:id/license` until it is deleted. `COMPLETED` keeps the hold. `INSPECTION` → `CLEANING` deletes it. After maintenance it stays until the vehicle is `AVAILABLE`.

## Configuration

From `apps/api/.env.example`. The process exits on boot when a required value is missing or out of range.

```mermaid
flowchart TD
  boot["Process start"] --> must["Required"]
  must --> db["DATABASE_URL<br/>Supabase Postgres, or :memory: in tests"]
  must --> supa["SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY<br/>unless a store is injected"]
  boot --> defaults["Defaults"]
  defaults --> host["HOST 0.0.0.0"]
  defaults --> port["PORT 3001, range 1 to 65535"]
  defaults --> jwt["JWT_SECRET placeholder or shorter than 32<br/>forbidden in production"]
  defaults --> exp["JWT_EXPIRES_IN 86400 seconds<br/>60 through 30 days"]
  defaults --> log["LOG_LEVEL info"]
  defaults --> cors["CORS_ORIGIN *<br/>blank or * forbidden in production"]
  defaults --> max["RATE_LIMIT_MAX 100, range 1 to 100000"]
  defaults --> window["RATE_LIMIT_WINDOW_MS 60000<br/>1000 through 3600000"]
  defaults --> authMax["AUTH_RATE_LIMIT_MAX 10<br/>clamped to RATE_LIMIT_MAX"]
  defaults --> proxy["TRUST_PROXY false"]
  defaults --> seed["SEED_ON_START false"]
  defaults --> swagger["ENABLE_SWAGGER on outside production<br/>always off in production"]
```

`pnpm db:seed` and `SEED_ON_START` create `admin@rentflow.local` / `Admin123!`, `client@rentflow.local` / `Client123!`, an active Sedan category, and sample vehicles.

## Out of scope

```mermaid
flowchart LR
  api["This API"] --> noPay["No card charge"]
  api --> noMail["No email"]
  api --> noRefresh["No refresh token and no revoke before expiry"]
  api --> noAuto["Reservation ACTIVE does not set the vehicle RENTED"]
  api --> noClientCancel["A client cannot cancel their own reservation"]
  api --> noDirect["Clients do not see Storage or Postgres"]
```
