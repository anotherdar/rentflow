# Data inventory and flows

Code-only inventory. Retention numbers, backups, and log lifetime are unknown unless deletion code exists.

## Storage

- Postgres: `DATABASE_URL`.
- Private buckets: `vehicles`, `documents`, `contracts`, `licenses`, `signatures`, `agencies` (`apps/api/src/modules/media/object-store.ts`).
- `signatures` is created and not written after sign. The signature lives on the PDF.
- No scheduled jobs. License cleanup runs on vehicle status change (`apps/api/src/modules/contracts/hold.ts`).
- RLS deny-all. The API is the writer.

## Categories

### Account

Fields: name, email, password hash, role, agencyId, phone, documentUrl, privacyAcceptedAt, tokenVersion, failed login, lock, suspend, createdAt. Table `users`.

- Client register and agency register set `privacyAcceptedAt`.
- Staff create does not.
- Password: argon2id. Never returned.
- Close client: anonymize name, email, phone, password; delete profile file. PDF and reservations stay.

### Agency

Public contact, logo, rental terms. Logo in `agencies`. No agency delete route.

### Fleet

Plate, brand, model, year, rate, currency, photo. Catalog is public for available cars of active agencies. Unauthenticated vehicle read omits the plate.

### Rental and contract

Reservation: dates, cost, currency, status. No delete. Survives account close.

Contract PDF: agency name, customer name and email, vehicle, plate, period, total, signature. License is not in the PDF (`apps/api/src/modules/contracts/pdf.ts`).

### License and signature

- License held in `licenses/{contractId}`.
- Profile copy in `documents/{userId}` while reuse or a hold needs it.
- Complete keeps the hold. Cleaning after inspection deletes it. Maintenance keeps it until available.
- Signature file is not kept after the PDF is saved.
- No license or signature base64 in Postgres.

### Billing

`agency_payments`: amount, DOP, kind, paidAt, recordedBy. Not public.

### Device and logs

- Web: session token in `sessionStorage`; locale and sidebar in `localStorage`. No cookies.
- Mobile: token in SecureStore.
- API logger redacts Authorization. Log retention unknown.
- Rate limit may use client IP. Persistence unknown.
- No analytics, Sentry, or AI SDK in app packages.

## Access

- Client: own rows and files.
- Agency office: that agency, and clients who rented there.
- Owner staff: all agencies and user identity plus reservation metadata. Cannot stream license, profile document, or contract PDF (`apps/api/src/modules/contracts/routes.ts`, `apps/api/src/modules/owner/owner.test.ts`).

## Flow

```mermaid
flowchart LR
  client[Client app] --> api[API]
  office[Agency office] --> api
  owner[Owner panel] --> api
  api --> db[(Supabase Postgres)]
  api --> files[(Supabase Storage)]
  web[Web browser] --> fonts[Google Fonts]
```

## Unknown

- Account, PDF, payment, log, and backup retention periods.
- Supabase region.
- Whether production still holds unused `signatures` objects.
