# Agency billing

This plan starts after [platform-owner-plan.md](platform-owner-plan.md). Clients stay free. An agency pays RentFlow for a bigger office and for placement. Renters still pay the agency for the car. They never pay RentFlow.

This cut is the MVP. The only payment method is cash. The agency pays the owner in cash, outside the app. The owner records that cash and then sets the plan or the boost. There is no card, no Azul, no invoice, and no RNC in this cut.

The later cut is the final version: Azul card billing, plus the legal setup to charge and invoice (RNC, DGII). That cut is specified at the end. Do not build it with this MVP.

## What similar products charge

Checked Dec 2026. Prices move. Confirm on the vendor page before copying a number.

Office software. The renter does not pay the vendor. The agency pays a subscription.

- [HQ Rental Software](https://hqrentalsoftware.com/pricing/): plan by fleet size. $120/month up to 10 vehicles, $175 up to 25, $250 up to 50, quote above that. Extra branch $50/month. Onboarding $550–$1,500. No booking commission on the pricing page.
- [RentSyst](https://rentsyst.com/price/): €55/month up to 15 vehicles, then a per-vehicle rate on the whole fleet (€3 at 16–50, down to €2 at 201–400). Annual is 10% off. Staff and branches are not metered.
- [Booqable](https://booqable.com/pricing/): $35 / $87 / $187 per month (yearly $29 / $69 / $149). Unlimited inventory. No commission. Extra staff and locations are add-ons. E-sign starts on the middle plan.

Marketplaces. The host pays a cut of the trip. The guest pays the trip, sometimes with a separate guest fee. That is not this product.

- Turo (US host plans, Jan 2026): no monthly fee. Turo keeps 10%, 20%, or 30% of the trip. The higher keep comes with a higher damage amount the host owes. See Turo Help, host earnings plans.
- Getaround US: closed to new rentals in Feb 2025. While open it kept about 40% and charged hardware. Do not copy it.

Sharetribe sells marketplace software to the platform owner, not to each agency. From late 2026 it is a subscription plus API credits, not a per-booking fee. It does not cap listings. Wrong shape for us.

## What we copy

Fleet size is the meter every car-rental office tool uses. Staff seats are the second meter (Booqable). A free cap keeps self-serve signup from [multi-agency-plan.md](multi-agency-plan.md): nobody approves an agency, and a tiny office can list cars before it pays.

We do not take a percent of the rental in this cut. That needs payouts, and the owner plan already left platform fees out. A cut on every booking also taxes walk-in rentals the agency typed in by hand. If the mobile catalog is later where bookings come from, a cut only on those bookings can be its own plan. Not this one.

We do not put third-party ads in the client app. The renter is not the customer. The paid "ad" is a boost the agency buys so its car ranks higher in the catalog.

## Locked rules

- A `CLIENT` pays RentFlow nothing. No guest fee, no checkout, no plan on the client.
- An agency has one plan: `FREE`, `FLEET`, or `PLUS`. New agencies start `FREE`. Only `OWNER` or owner `STAFF` can change it.
- Caps count every vehicle of that agency, any status. Parking a car in `MAINTENANCE` does not free a slot.
- Caps count staff: the `AGENCY` principal plus that agency's `STAFF` rows. Clients are not staff. An agency never creates a client, so a client cap does not exist.
- `FREE`: 5 vehicles, 1 staff (principal only), catalog listing, no boost.
- `FLEET`: 25 vehicles, 4 staff, catalog listing, no boost.
- `PLUS`: 100 vehicles, 11 staff, catalog listing, boosts allowed.
- Over the cap, `POST /vehicles` and `POST /users` return `409 PLAN_LIMIT`. Rows already stored stay. Nothing is deleted or hidden because of the cap.
- A downgrade does not delete cars or staff. Creates stay blocked until the count is under the new cap.
- Above 100 vehicles is not a self-serve plan. The owner raises that one agency's vehicle cap. No enterprise product.
- The payment method in this cut is cash. `FREE` needs no payment. Moving to `FLEET` or `PLUS`, raising a `PLUS` vehicle cap, or creating a boost, requires a recorded cash payment first.
- Cash is paid to the owner outside the app. The API does not collect cash. Owner staff record the payment: agency, amount in integer cents, currency `DOP`, kind `PLAN` or `BOOST`, and `paidAt`.
- Plan prices are not stored. The owner types the cash amount that was received. A zero or negative amount is `400`.
- A cash payment does not change the plan by itself. The owner sets the plan after the payment is recorded. A boost is created only after a `BOOST` payment for that agency.
- One cash payment covers one plan change or one boost. It is not a monthly invoice and it does not auto-renew. If the agency stops paying, the owner downgrades the plan by hand.
- A recorded cash payment is not edited or deleted. A wrong amount stays on the list. The owner records another payment if the first one was wrong.
- Rental money stays as it is: integer cents, `DOP` and `USD` apart, `ACTIVE` and `COMPLETED` only. A future RentFlow bill is not that revenue and does not mix into it.
- Boost: one vehicle, `startsAt` and `endsAt` in UTC, set by owner staff. A boost does not raise the vehicle cap. The vehicle must belong to a `PLUS` agency. Overlapping boosts on the same vehicle are `409`.
- Catalog order: boosted vehicles first, then the current catalog order. A boost never changes price, availability, or who can book.
- Public agency and vehicle reads do not include the plan or the caps.

## Data

Add `agencies.plan`: `FREE`, `FLEET`, or `PLUS`. Default `FREE`.

Add nullable `agencies.vehicle_cap`. Empty means the plan cap. Set only when the owner raises the limit past `PLUS`.

Add `agency_payments`: `id`, `agency_id`, `amount_cents`, `currency` (`DOP` only), `kind` (`PLAN` or `BOOST`), `paid_at`, `used_at`, `recorded_by` (owner user id), `created_at`. Empty `used_at` means the payment is unused. Restrict delete on agency. No card fields. No invoice number. No NCF.

Add `vehicle_boosts`: `id`, `agency_id`, `vehicle_id`, `payment_id`, `starts_at`, `ends_at`, `created_at`. Restrict delete on agency, vehicle, and payment.

## API

Owner routes, same role gate as `/owner/*`:

- `POST /owner/agencies/:id/payments` — body `amountCents`, `kind` (`PLAN` or `BOOST`), `paidAt`. Currency is `DOP`. Unknown agency is `404`. Amount not a positive integer is `400`.
- `GET /owner/agencies/:id/payments` — that agency's cash payments, newest first.
- `PATCH /owner/agencies/:id/plan` — body `plan`, optional `vehicleCap`. `vehicleCap` only when `plan` is `PLUS` and the number is above 100. Otherwise `400`. An upgrade, or a higher `vehicleCap`, takes the oldest unused `PLAN` payment on that agency and sets `used_at`. A downgrade, or the same plan and cap, needs no payment. No unused `PLAN` payment on an upgrade is `409`.
- `POST /owner/vehicles/:id/boosts` — body `startsAt`, `endsAt`. Agency must be `PLUS`. Takes the oldest unused `BOOST` payment, sets `used_at`, and stores that `payment_id`. Unknown vehicle is `404`. No unused `BOOST` payment is `409`.
- `DELETE /owner/boosts/:id` — removes a boost. The payment row stays. Unknown id is `404`.

Agency office:

- `GET /agencies/me` adds `plan`, `vehicleCount`, `vehicleCap`, `staffCount`, `staffCap`.
- Creates that would pass the cap return `409 PLAN_LIMIT` before any other write.

`GET /vehicles/catalog` sorts an active boost ahead of an unboosted vehicle. The payload does not say that a row is boosted.

## Web

Owner agency page gets a cash payment form, the payment list, the plan control, and the boost list for that agency's vehicles. The form records cash already received. It does not take a card.

Agency profile shows the four counts. At the cap, the vehicle form and the staff form stay visible and the API error is the block. No upgrade checkout.

## Mobile

No change, except catalog order. No plan, no price, no ad unit.

## Out of scope

Azul, card billing, dunning, invoices, NCF, e-CF, RNC, DGII, tax, a percent of the booking, guest fees, third-party ads, metering categories or reservations, deleting data on downgrade, a public pricing page, and the agency paying inside the app.

## Later cut: Azul and DGII

This is the final version. It starts only after the cash MVP is live, and only after RentFlow can legally charge and invoice in the Dominican Republic.

Before any card charge:

- RentFlow has an RNC and is a DGII taxpayer.
- RentFlow is authorized to issue fiscal receipts (NCF alta) and, for electronic invoices, is a DGII emisor electrónico: digital certificate, DGII certification, e-NCF.
- RentFlow is affiliated with Azul as a merchant. Azul ecommerce and Azul recurring payments are the card path. There is no Azul product named Plus in the public Azul catalog checked Dec 2026. `PLUS` in this plan is the agency plan, not an Azul product.

Then:

- The agency pays `FLEET`, `PLUS`, a cap raise, or a boost by card through Azul. Cash may stay as a second method the owner still records.
- A successful Azul charge records the payment and then applies the plan or the boost. A declined charge changes nothing.
- After DGII authorization, each paid charge gets the matching fiscal receipt. Until that authorization exists, Azul does not go live.
- Clients still pay RentFlow nothing. Rental money stays separate from RentFlow plan money.

Card data stays on Azul. RentFlow stores the Azul payment id, amount, currency, and status. It does not store a card number.

## Seed and tests

Seed agencies stay `FREE`. Give one seeded agency a used `PLAN` payment, `PLUS`, a used `BOOST` payment, and one boost so catalog order is visible.

API tests cover: `FREE` blocks the 6th vehicle and the 2nd staff user, clients are not counted, a non-`AVAILABLE` vehicle still counts, downgrade keeps rows and blocks creates, a plan upgrade without a cash payment is `409`, a recorded `PLAN` payment lets the owner set `FLEET` or `PLUS`, a boost without a `BOOST` payment is `409`, a boost on a non-`PLUS` agency is `409`, catalog puts the boosted vehicle first and does not flag it, rental revenue totals ignore the plan and the cash payments, `CLIENT` and agency staff get `403` on the owner plan and payment routes.

## Docs after the change

Update `README.md` and `AGENTS.md` for plans, caps, cash payments, and boosts. Update `ARCHITECTURE.md` for the agency plan, cash payments, and catalog order. Do not edit `Design.md`. Do not document Azul or DGII until that later cut is built.
