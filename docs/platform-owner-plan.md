# Platform owner

This plan starts after [multi-agency-plan.md](multi-agency-plan.md). That cut has `CLIENT`, `AGENCY`, and agency `STAFF`, and no owner. This cut adds the RentFlow owner and owner `STAFF` staff.

One API, one Postgres, one web app. The owner panel is a route tree on `apps/web`, not a new app. Mobile stays `CLIENT` only.

The owner sees every account and every agency, can suspend them, and reads a platform dashboard of how agencies are doing. The owner does not run an agency.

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
    text status
    text created_at
  }

  users {
    text id PK
    text email UK
    text password_hash
    text full_name
    text role "OWNER AGENCY STAFF or CLIENT"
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
```

Owner staff are `STAFF` with empty `agency_id`. Agency staff are `AGENCY` or `STAFF` with `agency_id`. Other tables keep the multi-agency columns.

```mermaid
flowchart TB
  owner["OWNER"] --> ownerAdmin["Owner STAFF"]
  agency["AGENCY"] --> agencyAdmin["Agency STAFF"]
  owner --> panel["/owner panel"]
  ownerAdmin --> panel
  agency --> office["Agency office"]
  agencyAdmin --> office
  client["CLIENT"] --> mobile["Mobile app"]
```

`STAFF` is one role with two workplaces. Empty `agency_id` means owner staff. A set `agency_id` means agency staff. Those two groups never share screens or routes.

```mermaid
flowchart TB
  me["GET /users/me"] --> role{"Role and agencyId"}
  role -->|OWNER| ownerHome["/owner"]
  role -->|"STAFF and agencyId empty"| ownerHome
  role -->|AGENCY| dash["/dashboard"]
  role -->|"STAFF and agencyId set"| dash
  role -->|CLIENT| blocked["Blocked screen"]
```

```mermaid
flowchart TB
  suspend["Suspend agency"] --> hide["Catalog and public agency hide"]
  hide --> block["New reservation is 409"]
  block --> active["ACTIVE rentals keep going"]
  restore["Restore agency"] --> show["Agency returns to catalog"]
```

```mermaid
flowchart LR
  report["GET /owner/report"] --> dash["/owner totals and chart"]
  agencies["GET /owner/agencies"] --> table["Agency table: rents and revenue"]
  dash --> table
  table --> detail["/owner/agencies/:id"]
```

## Locked rules

- Roles: `OWNER`, `AGENCY`, `STAFF`, `CLIENT`. `STAFF` replaced the old `ADMIN` name. Capabilities follow who they work for.
- Owner `STAFF` work for RentFlow with `OWNER`. `agency_id` stays empty. They use the owner panel with the same rights in this cut.
- Agency `STAFF` work for one agency with `AGENCY`. `agency_id` is required. They use that agency office only.
- Owner `STAFF` cannot open the agency office. Agency `STAFF` cannot open `/owner`. Same role name, different workplace, different rights.
- Wrong role is still `403`. Agency staff still get `404` for another agency's row. Owner routes are the exception: `OWNER` and owner `STAFF` may read every agency and every user.
- No public owner signup. Clients still register on mobile. Agencies still self-serve on `/register`. Nobody approves an agency.
- An owner or owner `STAFF` may create another owner `STAFF`. Those child accounts have the same owner pages and rights. There is no weaker child role. They do not create another `OWNER`.
- Owner staff do not create, edit, or delete a `CLIENT`, an `AGENCY`, or an agency `STAFF`. They do not edit vehicles, reservations, contracts, terms, logos, or agency contact fields.
- An owner does not impersonate, does not read a license or a profile document, and does not anonymize an account. Account close stays `DELETE /users/me`.
- Suspend is the owner action. A suspended user cannot log in. A suspended agency leaves the public catalog and rejects new bookings. Rentals already `ACTIVE` keep going so a car is not stranded.
- Money stays integer cents. `DOP` and `USD` stay separate. Revenue is `ACTIVE` and `COMPLETED` only, same as the agency dashboard.
- RentFlow stays a medium. Owner staff run the platform. They do not become the rental company.

## Data

Extend `users.role` with `OWNER`. Update the role check to `OWNER`, `AGENCY`, `STAFF`, `CLIENT`.

`STAFF` with empty `agency_id` is owner staff. `STAFF` with `agency_id` is agency staff. `OWNER` and `CLIENT` keep empty `agency_id`. `AGENCY` keeps required `agency_id`.

Add nullable `users.suspended_at`. Empty means the account can log in.

Add `agencies.status`: `ACTIVE` or `SUSPENDED`. Existing and new agencies start `ACTIVE`.

No new tables. No membership table.

## Auth

Login stays one route. `GET /users/me` returns `OWNER`, or `STAFF` with `agencyId` empty, for owner staff.

A suspended user, or a missing, closed, or stale token, is `401`. Login of a suspended account stays `401 INVALID_CREDENTIALS`, same as a lockout, so the response does not reveal the account. Five failed logins still lock 15 minutes.

Suspend bumps `tokenVersion`, so open sessions die. Restore clears `suspended_at` and does not bump again.

The owner cannot suspend their own user. Suspending the last `OWNER` is `409`.

Seed adds `owner@rentflow.local` / `Owner123!` with no agency. Production still refuses `SEED_ON_START=true`.

## API

Prefix stays `/api/v1`. Pagination stays as it is. Every route below requires `OWNER` or owner `STAFF`. `AGENCY`, agency `STAFF`, and `CLIENT` get `403`.

- `GET /owner/agencies` — `id`, `slug`, `name`, `city`, `status`, `createdAt`, staff count, vehicle count, vehicles by status, reservation counts by status, signed contract count, client count (clients with at least one reservation at that agency), revenue in cents per currency. Revenue is `ACTIVE` and `COMPLETED` only.
- `GET /owner/agencies/:id` — the public profile fields plus `status`, staff (`id`, `fullName`, `email`, `suspendedAt`), and the same counts and revenue as the list row. Unknown id is `404`.
- `POST /owner/agencies/:id/suspend` and `POST /owner/agencies/:id/restore`. Already in that state is `409`.
- `GET /owner/users` — `id`, `fullName`, `email`, `role`, `phone`, `agencyId`, `suspendedAt`, `lockedUntil`, `createdAt`. Optional `role` and `q` (email or name, case-insensitive).
- `GET /owner/users/:id` — that user, plus reservations across agencies: `id`, `agencyId`, `agencyName`, `vehicleId`, `status`, `startDate`, `endDate`, `currency`, `totalCost`. No document, no license.
- `POST /owner/users/:id/suspend` and `POST /owner/users/:id/restore`.
- `POST /owner/users/:id/unlock` — clears `failedLoginCount` and `lockedUntil`. Not locked is `409`.
- `POST /owner/users` — creates owner `STAFF` only. Body: `fullName`, `email`, `password`, optional `phone`. `agency_id` stays empty. A `role` other than `STAFF`, or a body `agencyId`, is `403`. Duplicate email is `400`.
- `GET /owner/report` — platform dashboard payload: agency counts (`ACTIVE`, `SUSPENDED`), users by role, vehicles by status, reservations by status, signed contract count, revenue totals in cents per currency, and the last 6 UTC months of revenue per currency. Same earning rule as the agency dashboard: `ACTIVE` and `COMPLETED` only. `DOP` and `USD` stay separate. The per-agency table on `/owner` comes from `GET /owner/agencies`.

Suspended agency effects, outside these routes:

- `GET /vehicles/catalog` and `GET /agencies` omit `SUSPENDED` agencies. `GET /agencies/:slug` is `404`.
- `POST /reservations` on that agency's vehicle is `409`.
- Staff of that agency can still log in and finish work already in the office. They do not gain a new write.

## Web

Same login. After `GET /users/me`:

- `OWNER` or owner `STAFF` opens `/owner`.
- `AGENCY` or agency `STAFF` opens the agency office.
- `CLIENT` stays on the blocked screen.
- Owner staff on an agency office route are sent to `/owner`.
- Agency staff or `CLIENT` on `/owner` see the blocked screen until logout.

Owner pages:

- `/login`, `/terms`, `/privacy` — public, same as today
- `/owner` — dashboard: platform totals, six-month revenue chart, and a table of every agency with rental counts and revenue
- `/owner/agencies` — same agency table, plus suspend and restore
- `/owner/agencies/:id` — one agency: profile, staff, rental counts, revenue, suspend and restore
- `/owner/users` — every account, filter by role, create a child owner `STAFF`, suspend, restore, unlock
- `/owner/users/:id` — one account and that user's reservations across agencies
- `/profile` — own name and password only

Owner staff do not open agency office routes: `/dashboard`, `/vehicles`, `/categories`, `/reservations`, `/contracts`, `/clients`, `/users`. Those stay `AGENCY` and agency `STAFF`.

Create child owner `STAFF` is a form on `/owner/users`, not a public page.

`/owner` is the owner dashboard. It reuses the agency dashboard metrics where they fit: vehicles available, rented, maintenance, pending reservations, signed contracts, revenue, and the six-month chart, summed across agencies. Below that, each agency row shows rental counts and revenue so the owner can compare offices.

Copy is Spanish by default, with English, in the existing locale files.

No second shell design. Reuse the office shell and swap the nav.

## Mobile

Mobile stays `CLIENT` only. `OWNER`, owner `STAFF`, `AGENCY`, and agency `STAFF` cannot use the client app. Those tokens hit the blocked screen, then logout.

To rent a car, that person creates a separate `CLIENT` account. Email stays globally unique, so that client account needs a different email. Owner and agency work stay on the web app.

## Terms and privacy

This cut updates `/terms` and `/privacy` again, Spanish and English. This is a product plan, not legal advice.

App terms must say:

- RentFlow may suspend an account or an agency. A suspended agency leaves the catalog. An active rental keeps going.
- Owner staff do not rent cars and do not take over an agency office.

Privacy must say:

- RentFlow owner staff can see account and rental summaries across agencies.
- Owner staff do not read a license or a profile document.
- Suspend and restore are RentFlow actions on the account or the agency.

## Out of scope

A separate owner app, impersonation, agency approval, payouts, invoices, platform fees, moving staff to another agency, editing fleet or rental rows, reading licenses, anonymizing users, email alerts, and CSV export.

## Seed and tests

API tests cover: agency staff and `CLIENT` get `403` on `/owner/*`, owner staff list agencies and users across agencies, owner creates a child owner `STAFF` who can use the same owner routes, suspend and restore a user (login `401` while suspended, session dies), cannot suspend the last owner or yourself, unlock clears a lockout, create owner staff rejects `CLIENT`, `AGENCY`, and `OWNER`, and rejects a body `agencyId`, suspend agency hides catalog and public agency and blocks a new reservation, an `ACTIVE` rental on that agency still reads, report and agency rows keep `DOP` and `USD` apart, revenue ignores `PENDING` and `CANCELLED`, and the agency table matches that agency's reservation and revenue counts.

Web test: `OWNER` and owner `STAFF` land on `/owner`. `AGENCY` does not.

Mobile: owner or agency staff sessions stay on the blocked screen and cannot reach explore, reservations, or contracts.

## Docs after the change

Update `README.md` and `AGENTS.md` for `OWNER`, owner `STAFF`, owner routes, suspend, the seed owner, and the updated `/terms` and `/privacy` copy. Update `ARCHITECTURE.md` for the role check and the web route map. Do not edit `Design.md`. Update `design/README.md` only if the office shell layout changes.
