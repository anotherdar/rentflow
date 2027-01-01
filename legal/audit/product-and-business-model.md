# Product and business model

Engineering audit for the terms and privacy rewrite. Not legal advice.

## Product

- Name: RentFlow (`README.md`, `apps/mobile/app.config.ts`).
- Legal entity, registered address, RNC, and a real legal mailbox: not in the repo.
- Published contact today: `legal@rentflow.local` (placeholder).
- Local URLs: API `http://localhost:3001`, web `http://localhost:5173`. Production domains: not in the repo.

## What it does

RentFlow is agency office software plus a multi-agency catalog and a client app.

- Clients (`CLIENT`) use iOS and Android: browse, book, sign, close account.
- Agencies (`AGENCY` and agency `STAFF`) use the web office.
- RentFlow (`OWNER` and owner `STAFF`) uses the owner panel.
- Public reads: catalog, agency pages, `/plans`, `/terms`, `/privacy`.

Sources: `AGENTS.md`, `ARCHITECTURE.md`, `apps/web/src/app/router.tsx`.

## Money

- Client pays the agency for the car, outside RentFlow. Reservation stores `totalCost` only.
- Agency pays RentFlow in cash for `PLAN`, `BOOST`, `CAMPAIGN`, or `LATE_FEE`. Owner records the cash. The API does not collect cash.
- No card processor, invoice, or booking commission in this cut.
- Plan prices are not stored. `/plans` shows limits, not prices.

Sources: `README.md`, `AGENTS.md`, `apps/api/src/modules/billing/service.ts`, `docs/agency-billing-plan.md`.

## Role

RentFlow is not a silent listing board. It hosts booking and signing, holds the license, writes the PDF, ranks featured cars and campaigns, sets plan caps, records plan cash, and can suspend accounts and agencies.

It does not own the cars, set the rental price, or collect the rental payment. The rental contract PDF is titled as the agency rental contract.

This mix needs attorney review before anyone calls RentFlow a neutral intermediary.

## Accounts

- Client register: `POST /auth/register`, `privacyAccepted: true`. Mobile checkbox is privacy only.
- Agency register: `POST /auth/register-agency`. Web checkbox names privacy and terms. API still requires only `privacyAccepted`.
- Staff accounts are created by an admin. No privacy checkbox on that path.
- No email verification.
- Client close: `DELETE /users/me`. Blocked while a rental is open or a license is held.
- Suspension: owner routes. Suspended agency leaves the catalog. Active rentals continue.

## Unresolved

- Legal name, address, contact, production domains.
- Age rules.
- Target countries beyond Dominican signals (Spanish default, DOP, seed cities).
- How agencies hand cash to RentFlow.
- Refund or paid-plan cancel rules.
