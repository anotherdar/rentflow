# Multi-agency marketplace

This is a product plan. RentFlow stays one API, one Postgres, and one mobile app. The app lists cars from every agency. Each agency keeps its own back office.

Do not invent extra tenancy. One shared schema with `agency_id` is the model. Schema-per-agency and database-per-agency are out.

## Diagrams

```mermaid
erDiagram
  agencies ||--o{ users : "agency staff"
  agencies ||--o{ vehicle_categories : owns
  agencies ||--o{ vehicles : owns
  agencies ||--o{ reservations : owns
  agencies ||--o{ contracts : owns
  agencies ||--|| rental_terms : owns
  users ||--o{ reservations : books
  vehicle_categories ||--o{ vehicles : classifies
  vehicles ||--o{ reservations : "is booked in"
  reservations ||--o| contracts : "is signed as"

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
    text created_at
  }

  users {
    text id PK
    text email UK
    text password_hash
    text full_name
    text role "CLIENT AGENCY or STAFF"
    text agency_id FK
    text phone
    text document_url
    text privacy_accepted_at
    int token_version
    int failed_login_count
    text locked_until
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
    text currency
    text status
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
    text status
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
```

`CLIENT` users have empty `agency_id`. `AGENCY` and agency `STAFF` users belong to one agency. Contracts copy `agency_id` from the reservation. Deletes stay restricted.

```mermaid
flowchart TB
  login["Login or register"] --> role{"Role"}
  role -->|CLIENT| mobile["Mobile app"]
  role -->|AGENCY or agency STAFF| office["Web agency office"]
  role -->|CLIENT on web| blockedWeb["Blocked screen"]
  role -->|AGENCY or STAFF on mobile| blockedMobile["Blocked screen"]
```

```mermaid
flowchart LR
  client["CLIENT"] --> catalog["Mixed catalog"]
  catalog --> agencyA["Agency A car"]
  catalog --> agencyB["Agency B car"]
  agencyA --> bookA["Reservation at A"]
  agencyB --> bookB["Reservation at B"]
  bookA --> seeA["Agency A can see client"]
  bookB --> seeB["Agency B can see client"]
```

A client who rented only from A stays hidden from B. If the same client rents from both, both offices see that client, each with only its own history.

```mermaid
sequenceDiagram
  participant C as CLIENT
  participant M as Mobile
  participant A as API

  C->>M: Explore
  M->>A: GET /vehicles/catalog
  C->>M: Agencies tab
  M->>A: GET /agencies
  C->>M: Open agency or car
  M->>A: GET agency by slug
  C->>M: Book dates
  M->>A: POST reservations
  C->>M: Sign after approve
  M->>A: GET rental terms for agency
  M->>A: POST contracts
```

## Locked rules

- A `CLIENT` is a platform account. One login rents from any agency.
- Booking still blocks the vehicle, not the client. A client may hold more than one `PENDING`, `APPROVED`, or `ACTIVE` rental, including at different agencies.
- Profile `documents` stay until that client has no `PENDING`, `APPROVED`, or `ACTIVE` rental and no held contract license, across every agency. Same cleanup as today, keyed by `userId`.
- Roles in this cut: `CLIENT`, `AGENCY`, `STAFF`. `STAFF` is hired help, not a tenant. A `STAFF` user belongs to one agency. One agency may have several staff. No membership table. One person, one agency.
- `AGENCY` is the office principal created at agency signup. Agency `STAFF` get the same office capabilities as `AGENCY`, scoped to that agency.
- Categories belong to one agency. Mixed catalog filters by category name.
- Agencies self-serve. No owner role in this cut.
- Wrong role is still `403`. A client reading another user's reservation or contract is still `404`. Agency staff reading another agency's row is `404`.
- An agency never creates, edits, or deletes a `CLIENT`. Clients sign up on mobile. Agency staff accounts created in the office are `STAFF` only.
- An agency sees a client only after that client has at least one reservation for that agency's vehicle. A rental at another agency does not hide that client. A client who never rented from this agency stays hidden (`404`). Client records are read-only for the agency.
- Agency rental history, contracts, and license preview for that client show only this agency's rows. Platform-wide account management is not an agency job.
- RentFlow is only a medium. It does not own the cars, does not rent the cars, and is not a party to the rental. The rental is between the client and that agency.

## Data

Keep the current Supabase project and `DATABASE_URL`. The API stays the only writer. RLS stays deny-all.

New table `agencies`:

- `id` — internal key. Foreign keys use this.
- `name` — required, trimmed, unique case-insensitively.
- `slug` — required, unique, lowercase URL name (`acme-rentals`). Public agency pages use the slug. If signup omits it, derive it from `name`. If that slug is taken, append `-2`, `-3`, and so on.
- `phone` — required contact phone.
- `email` — required contact email. This is not the office login email.
- `address` — required street address.
- `city` — required city.
- `hours` — required working hours as one text body.
- `logo_url` — API path to the logo, or empty until a logo is uploaded.
- `created_at`

Slug rules: `a-z`, `0-9`, and hyphens only, no leading or trailing hyphen, length 2 to 80.

Add `agency_id` (required, restrict delete) to `vehicle_categories`, `vehicles`, `reservations`, `contracts`, and `rental_terms`. Add nullable `agency_id` to `users`: empty for `CLIENT`, required for `AGENCY` and for agency `STAFF`. Update the role check to `CLIENT`, `AGENCY`, `STAFF`.

Uniqueness:

- `users.email` stays global.
- Category name is unique per agency, case-insensitive.
- License plate is unique per agency.
- `rental_terms` is one row per agency, not the singleton `default`.

Existing rows backfill to one agency so current seed data still opens. Existing live `ADMIN` users become `AGENCY` on that agency.

Keep the current private buckets. Add private bucket `agencies` for logos. Logo keys use the agency `id`. Other object keys stay as they are.

## Auth

`POST /auth/register` stays client signup. It still creates `CLIENT` with `agency_id` empty and still requires `privacyAccepted: true`.

Add `POST /auth/register-agency`. Public. Body: agency `name`, optional `slug`, `phone`, `email`, `address`, `city`, `hours`, principal `fullName`, login `email`, `password`, optional principal `phone`, `privacyAccepted: true`. Creates the agency, the first `AGENCY` user for that agency, and default rental terms for that agency. Returns `{ accessToken, user }` like login. Duplicate login email, agency name, or slug is `400`. Logo is uploaded after signup.

Login, logout, password change, lockout, and `tokenVersion` stay as they are. Role and `agency_id` come from the database, not from a client-supplied header.

## API

Prefix stays `/api/v1`. Pagination stays as it is.

Public reads, no token:

- `GET /agencies` — `id`, `slug`, `name`, `city`, `logoUrl`
- `GET /agencies/:slug` — `id`, `slug`, `name`, `phone`, `email`, `address`, `city`, `hours`, `logoUrl`
- `GET /agencies/:slug/logo` — logo bytes. `404` if none.
- `GET /vehicles/catalog` — available vehicles from every agency. Optional `agencyId` or `agencySlug`. Optional `category` name, case-insensitive, across agencies. Each item adds `agencyId`, `agencySlug`, `agencyName`, and `agencyLogoUrl`.
- `GET /vehicles/:id` without a token still returns the teaser, plus `agencyId`, `agencySlug`, and `agencyName`.
- `GET /vehicles/:id/image`
- `GET /vehicle-categories/active` — distinct active category names for the mixed catalog. Optional `agencyId` returns that agency's active categories.

Signed-in:

Office routes below allow `AGENCY` and agency `STAFF`. Both are scoped to `request` user's `agency_id`.

- `GET /rental-terms` for agency staff returns that agency's terms.
- `GET /rental-terms?agencyId=` for `CLIENT` returns that agency's terms. Missing or unknown `agencyId` is `400` or `404`.
- `PATCH /rental-terms` writes only that agency's row.
- `GET /agencies/me` returns that agency profile, including contact fields. Register this path before `GET /agencies/:slug` so `me` is never treated as a slug.
- `PATCH /agencies/me` updates `name`, `slug`, `phone`, `email`, `address`, `city`, and `hours` for that agency only. Duplicate name or slug is `400`. If `slug` changes and a logo exists, rewrite `logoUrl` to the new slug path.
- `POST /agencies/me/logo` uploads a PNG, JPEG, or WEBP logo, compresses it like a vehicle photo, stores it in `agencies`, and sets `logoUrl` to `/api/v1/agencies/:slug/logo`.

Staff:

- `GET /users` returns the `AGENCY` principal and `STAFF` rows for that agency only.
- `POST /users` creates `STAFF` only, with that agency's `agency_id`. A body `role` of `CLIENT` or `AGENCY` is `403`.
- `GET/PATCH/DELETE /users/:id` works only for staff of that agency. A `CLIENT` id on these writes is `404`.
- Staff cannot change a user to `CLIENT`, and cannot delete or demote the `AGENCY` principal.

Clients:

- The clients list returns `CLIENT` users who have at least one reservation for a vehicle of that agency, even if that client also rented elsewhere.
- `GET /users/:id` for a `CLIENT` succeeds only when that client has such a reservation. Otherwise `404`.
- Reservations, contracts, `GET /users/:id/document`, and held-license reads for that client stay inside this agency. Other agencies' rentals are omitted. Hold rules still apply.
- `PATCH` and `DELETE` on a `CLIENT` by agency staff are `404`.

`POST /reservations` stays `CLIENT`. Vehicle must belong to a real agency and still be `AVAILABLE`. Date overlap still uses that vehicle's blocking reservations. The reservation stores `agency_id` from the vehicle.

`POST /contracts` still requires an `APPROVED` reservation owned by the caller. Terms on the sign path are that reservation's agency terms. PDF shows the agency name. License hold and delete rules do not change, except cleanup still looks at every agency.

## Web

Public routes: `/login`, `/register`, `/terms`, `/privacy`. `/register` is agency signup and collects agency name, slug, phone, email, address, city, hours, and the first `AGENCY` account. After success the session is `AGENCY` and the office opens.

`/login` stays. `GET /users/me` must return `AGENCY` or agency `STAFF`. A `CLIENT` still sees the blocked screen.

Office routes stay. Every list and write is that agency. Profile edits the signed-in staff user, the agency contact and location fields, the logo, and that agency's rental terms.

`/users` is staff only. The form creates and edits `STAFF` accounts for this agency. It lists the `AGENCY` principal and those staff. It does not offer `CLIENT`, and it does not list clients.

`/clients` stays read-only. It lists every client who rented from this agency, including clients who also rented elsewhere. History and license preview on that page are this agency only. No create, edit, or delete. A client who never rented from this agency does not appear.

## Mobile

`CLIENT` only. Explore is the home tab. It reads the mixed catalog of every agency's cars, shows agency name and logo on the car, and may filter by category name. A new Agencies tab lists every agency. Agency profile shows slug, contact, location, hours, logo, and that agency's cars. Vehicle detail shows the agency name and links to that profile.

Contracts and sign stay as they are. Sign loads `GET /rental-terms?agencyId=` for that reservation's agency. `{{dates}}` still fills the rental period.

Register on mobile stays client register. Agency signup lives on the web.

## Terms and privacy

This cut updates `/terms` and `/privacy` in the web locale files, Spanish and English. Mobile still loads those pages. This is a product plan, not legal advice. Replace operator placeholders before a public listing.

App terms (`/terms`) must say:

- RentFlow is a medium. Agencies list and rent their own cars. RentFlow does not own the cars and is not the rental company.
- A client uses one account to rent from any agency. The rental contract is with that agency.
- Rental terms on the sign screen are that agency's rules. They are not the RentFlow terms.
- The agency is responsible for the car, the price, pickup, return, damage, and disputes. A claim goes to the agency.

Privacy (`/privacy`) must say:

- One client account can rent from more than one agency.
- An agency sees a client only after that client books that agency's car. That agency sees only its own rentals, contracts, and held license for that client.
- Agency contact fields and the logo are public.
- License hold and cleanup still follow the current rules, across every agency.

Agency signup and client register still require the privacy checkbox. Agency signup also accepts the updated terms.

Rental terms stay on `rental_terms`, one row per agency. Do not put agency rental rules on `/terms`.

## Out of scope

Separate databases, schema-per-tenant, per-agency client accounts, one-rental-per-client, membership tables, a RentFlow owner panel, agency approval, map pins, structured hour rows, storage key prefixes, and changing license-hold timing.

## Seed and tests

Local seed creates two agencies with slug, contact, location, hours, an `AGENCY` principal, categories, vehicles, and terms, plus the existing client account. Logos may be empty in seed.

API tests cover: agency signup creates `AGENCY`, slug uniqueness and lookup, mixed catalog, agency isolation (`404` across agencies), staff create rejects `CLIENT` and `AGENCY`, agency `STAFF` can use the office, a client who rented from two agencies appears on both lists, each office sees only its own history for that client, a client who never rented from the agency stays hidden, client writes by agency staff are `404`, category name filter, per-agency terms, logo upload and public read, client booking at two agencies, and profile license kept while any agency still has an open rental or hold.

## Docs after the change

Update `README.md` and `AGENTS.md` for `AGENCY` and agency `STAFF`, agency signup, agency profile fields, slug reads, logo bucket, staff-only user writes, agency-bound client reads, scoped office reads, catalog agency fields, per-agency terms, and the updated `/terms` and `/privacy` copy. Update `ARCHITECTURE.md` for the schema, request path, and web/mobile route maps. Do not edit `Design.md`. Update `design/README.md` only if web layout or HTML refs change.
