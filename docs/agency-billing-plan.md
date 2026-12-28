# Agency billing

This plan starts after [platform-owner-plan.md](platform-owner-plan.md). Clients stay free. An agency pays RentFlow for a bigger office and for placement. Renters still pay the agency for the car. They never pay RentFlow.

This cut is the MVP. The only payment method is cash. The agency pays the owner in cash, outside the app. The owner records that cash and then sets the plan, the boost, or the campaign. A paid plan is billed monthly, every 6 months, or yearly. The agency picks that period. If the period ends and the cash is not recorded, a 7-day grace starts, then the office hits a paywall, and the owner can record a late fee before restoring the plan. A deal is a plan feature. The agency creates it. It does not need a cash payment. There is no card, no Azul, no invoice, and no RNC in this cut.

The later cut is the final version: Azul card billing, plus the legal setup to charge and invoice (RNC, DGII). That cut is specified at the end. Do not build it with this MVP.

## Diagrams

```mermaid
flowchart LR
  client["Client"] -->|"pays for the car"| agency["Agency"]
  agency -->|"pays cash"| rentflow["RentFlow"]
  client -->|"pays RentFlow nothing"| rentflow
```

The client never pays RentFlow. The agency pays RentFlow in cash, outside the app.

```mermaid
flowchart TB
  free["Free: 5 cars, no extra staff, no featured cars, no deals, no campaigns"] --> fleet["Fleet: 25 cars, 3 extra staff, 1 featured car, 2 deals, 1 campaign"]
  fleet --> plus["Plus: 100 cars, 10 extra staff, 5 featured cars, 10 deals, 2 campaigns"]
  plus --> more["Need more: contact RentFlow"]
```

A new agency starts on Free. RentFlow moves it up after cash is recorded.

```mermaid
sequenceDiagram
  participant A as Agency
  participant R as RentFlow
  participant P as Agency plan page

  A->>P: Picks monthly, every 6 months, or yearly
  A->>R: Pays cash outside the app
  R->>R: Records the cash on the agency page
  R->>R: Sets Fleet or Plus
  P->>A: Shows the new car and staff limits and the paid-until date
```

Recording cash does not change the plan. RentFlow sets the plan after the cash is on the list. Without that cash, the upgrade is refused. The agency's period pick sets how long that paid plan lasts. It does not collect cash.

```mermaid
flowchart TB
  ends["Paid period ends"] --> grace["7-day grace. Office still works."]
  grace --> paid{"Cash recorded and period extended?"}
  paid -->|Yes| stay["Plan stays. No late fee."]
  paid -->|No| wall["Paywall. Staff can log in. Office routes stop."]
  wall --> restore{"Owner records plan cash and a late fee?"}
  restore -->|Yes| reopen["Owner restores Fleet or Plus"]
  restore -->|No| free["Owner may set Free. Paywall lifts. Free caps apply."]
```

Boosts and campaigns keep their own date range. They do not follow the plan period. Clients still see listed cars during grace and during the paywall.

```mermaid
flowchart TB
  add["Agency adds a car or a staff login"] --> under{"Under the plan limit?"}
  under -->|Yes| save["Saved"]
  under -->|No| block["Blocked. Existing cars and staff stay."]
  block --> contact["Contact RentFlow for additional limits"]
```

Every car counts, including cars in maintenance. Clients do not count as staff.

```mermaid
flowchart TB
  settings["Settings"] --> see["See plans"]
  see --> planPage["Plan page"]
  form["Form stays visible"] --> tryUse["Agency tries the locked action"]
  tryUse --> dialog["Upsell dialog"]
  dialog --> planPage
  plusLimit["Plus at the limit"] --> contactDialog["Contact RentFlow dialog"]
  hasPlan["Agency has the plan"] --> open["Normal button. Action works."]
```

Settings opens the plan page. The form stays on screen. A locked action opens a dialog. After the agency has the plan, the restriction is gone.

```mermaid
flowchart LR
  visitor["Anyone"] --> publicPlans["Public plans page"]
  publicPlans --> cards["Free, Fleet, Plus"]
  publicPlans --> register["Create an agency"]
  publicPlans --> contact["Contact RentFlow"]
```

The public page shows the three plans. It does not take a payment and it does not change an agency plan.

```mermaid
flowchart TB
  paid["Agency is on Fleet or Plus"] --> cash["Agency pays cash for a featured car"]
  cash --> record["RentFlow records the cash"]
  record --> under{"Under the featured-car limit?"}
  under -->|Yes| feature["RentFlow features that car for a date range"]
  under -->|No| block["Blocked. Existing featured cars stay."]
  feature --> catalog["Catalog shows that car first"]
```

Free cannot feature a car. Fleet can feature 1 car. Plus can feature 5. A featured car keeps its price and availability.

```mermaid
flowchart TB
  paidDeal["Agency is on Fleet or Plus"] --> createDeal["Agency creates a deal on one car"]
  createDeal --> dealLimit{"Under the deal limit?"}
  dealLimit -->|Yes| showDeal["Clients see the lower price on those dates"]
  dealLimit -->|No| blockDeal["Blocked. Existing deals stay."]
  showDeal --> book["Booking stores the deal price"]
```

A deal is a percent off one car for a date range. Free cannot create a deal. Fleet can keep 2 deals. Plus can keep 10. A deal does not move the car up the catalog.

```mermaid
flowchart TB
  paidCamp["Agency is on Fleet or Plus"] --> cashCamp["Agency pays cash for a campaign"]
  cashCamp --> recordCamp["RentFlow records the cash"]
  recordCamp --> campLimit{"Under the campaign limit?"}
  campLimit -->|Yes| runCamp["RentFlow runs the campaign for a date range"]
  campLimit -->|No| blockCamp["Blocked. Existing campaigns stay."]
  runCamp --> listCamp["That agency and its cars rank above agencies with no campaign"]
```

A campaign promotes the agency, not one car. Free cannot run a campaign. Fleet can run 1. Plus can run 2. A boosted car still ranks above a campaign car.

```mermaid
erDiagram
  agencies ||--o{ users : "agency staff"
  agencies ||--o{ vehicles : owns
  agencies ||--o{ agency_payments : "cash received"
  agencies ||--o{ vehicle_boosts : features
  agencies ||--o{ vehicle_deals : discounts
  agencies ||--o{ agency_campaigns : promotes
  vehicles ||--o{ vehicle_boosts : "is featured in"
  vehicles ||--o{ vehicle_deals : "has a deal"
  agency_payments ||--o| vehicle_boosts : "pays for"
  agency_payments ||--o| agency_campaigns : "pays for"

  agencies {
    text id PK
    text plan "FREE FLEET or PLUS"
    text billing_cycle "MONTHLY SEMIANNUAL or YEARLY"
    text plan_ends_at
    int vehicle_cap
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

`vehicle_cap` stays empty unless RentFlow raises the car limit past Plus. `billing_cycle` and `plan_ends_at` stay empty on Free. Other agency columns stay as they are in the owner cut. Billing status is derived from `plan_ends_at`. It is not stored.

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

We do not put third-party ads in the client app. The renter is not the customer. A boost is a paid spot for one car. A campaign is a paid spot for the agency. A deal is the agency's own discount for the client. The client still pays the agency, not RentFlow.

## Locked rules

- A `CLIENT` pays RentFlow nothing. No guest fee, no checkout, no plan on the client.
- An agency has one plan: `FREE`, `FLEET`, or `PLUS`. New agencies start `FREE`. Only `OWNER` or owner `STAFF` can change it.
- Caps count every vehicle of that agency, any status. Parking a car in `MAINTENANCE` does not free a slot.
- Caps count staff: the `AGENCY` principal plus that agency's `STAFF` rows. Clients are not staff. An agency never creates a client, so a client cap does not exist.
- `FREE`: 5 vehicles, 1 staff (principal only), catalog listing, 0 boosts, 0 deals, 0 campaigns.
- `FLEET`: 25 vehicles, 4 staff, catalog listing, 1 boost, 2 deals, 1 campaign.
- `PLUS`: 100 vehicles, 11 staff, catalog listing, 5 boosts, 10 deals, 2 campaigns.
- A boost, a deal, or a campaign counts until `ends_at`. An ended row frees the slot. A row that has not started still fills the slot.
- Over the cap, `POST /vehicles` and `POST /users` return `409 PLAN_LIMIT`. Rows already stored stay. Nothing is deleted or hidden because of the cap.
- A downgrade does not delete cars, staff, boosts, deals, or campaigns. Creates stay blocked until the count is under the new cap.
- Above 100 vehicles is not a self-serve plan. The agency contacts RentFlow for a larger fleet. RentFlow staff then raise that agency's vehicle cap. No enterprise product.
- The payment method in this cut is cash. `FREE` needs no payment. Moving to `FLEET` or `PLUS`, raising a `PLUS` vehicle cap, extending a paid period, creating a boost, or creating a campaign, requires a recorded cash payment first. A deal needs no cash payment.
- A paid plan lasts one period: `MONTHLY`, `SEMIANNUAL` (every 6 months), or `YEARLY`. The agency picks the period on `/plan`. That pick does not change the plan and does not collect cash. An empty pick is `400` when the owner tries to set `FLEET` or `PLUS`. A cycle change applies at the next period start. It does not rewrite the current `plan_ends_at`.
- Period length is UTC calendar time from the period start: one month, six months, or one year. When the owner first sets `FLEET` or `PLUS`, the period starts that UTC day. `FREE` has no period.
- Cash is paid to the owner outside the app. The API does not collect cash. Owner staff record the payment: agency, amount in integer cents, currency `DOP`, kind `PLAN`, `BOOST`, `CAMPAIGN`, or `LATE_FEE`, and `paidAt`.
- Plan prices are not stored. The owner types the cash amount that was received. A zero or negative amount is `400`. The same is true of a late fee.
- A cash payment does not change the plan by itself. The owner sets the plan after the payment is recorded. A boost is created only after a `BOOST` payment for that agency. A campaign is created only after a `CAMPAIGN` payment for that agency.
- One cash payment covers one plan period, one late fee, one boost, or one campaign. Nothing auto-renews. Extending `FLEET` or `PLUS` takes an unused `PLAN` payment and moves `plan_ends_at` forward by the current cycle. If the agency paid on time or during grace, the next period starts at the old `plan_ends_at`. If the agency is past due, the next period starts on the UTC day the owner restores the plan.
- After `plan_ends_at`, the agency has 7 UTC calendar days of grace. The office still works. In grace, the owner extends the period after a `PLAN` payment is recorded. No late fee.
- After those 7 days with no extension, the agency is past due. Agency and agency staff can still log in. Every office route shows a paywall and the office API returns `403 PLAN_PAST_DUE`, except login, logout, session, `GET /users/me`, and `GET /agencies/me`. Existing cars, staff, reservations, contracts, boosts, deals, and campaigns stay. Public catalog reads still list those cars. Clients never see the paywall.
- Restoring a past-due agency to `FLEET` or `PLUS` needs an unused `PLAN` payment and an unused `LATE_FEE` payment. The owner types both amounts. If they still do not pay, the owner sets `FREE` by hand. The paywall lifts. Free caps apply. Existing rows stay. A late fee is not required to drop to Free.
- The owner does not extend a paid period by changing `plan_ends_at` with no `PLAN` payment.
- A recorded cash payment is not edited or deleted. A wrong amount stays on the list. The owner records another payment if the first one was wrong.
- Rental money stays as it is: integer cents, `DOP` and `USD` apart, `ACTIVE` and `COMPLETED` only. A future RentFlow bill is not that revenue and does not mix into it.
- Boost: one vehicle, `startsAt` and `endsAt` in UTC, set by owner staff. A boost does not raise the vehicle cap. The vehicle must belong to a `FLEET` or `PLUS` agency. A `FREE` agency is `409`. At the boost limit, a new boost is `409 PLAN_LIMIT`. Overlapping boosts on the same vehicle are `409`.
- Catalog order: boosted vehicles first, then cars from an agency with an active campaign, then the current catalog order. A boost never changes price, availability, or who can book.
- `GET /agencies` lists agencies with an active campaign first. A campaign does not change the agency profile fields.
- Deal: one vehicle, `percentOff` from 1 to 90, `startsAt` and `endsAt` in UTC. Agency staff create, edit, and end their own deals. A `FREE` agency is `409`. At the deal limit is `409 PLAN_LIMIT`. Overlapping deals on the same vehicle are `409`.
- Deal price: `dailyRate * (100 - percentOff) / 100`, then drop any fraction of a cent. The result must stay at least 1. Otherwise `400`. Cost still lives in `@rentflow/shared`. The reservation stores that deal total. A later deal change does not rewrite an existing reservation.
- A deal applies only when the rental start date falls inside the deal dates. Catalog and vehicle reads show the deal price and the normal price while the deal is active.
- Campaign: one agency, `startsAt` and `endsAt` in UTC, set by owner staff. The agency must be `FLEET` or `PLUS`. A `FREE` agency is `409`. At the campaign limit is `409 PLAN_LIMIT`. Overlapping campaigns on the same agency are `409`.
- Public agency and vehicle reads do not include the plan or the caps. They may include an active deal price. They do not say that a car is boosted or that an agency is on a campaign.
- RentFlow stays a medium. A plan, a boost, a deal, or a campaign does not make RentFlow the rental company. The client still pays the agency for the car.

## What the agency sees

Office copy uses these names. It does not show `FREE`, `FLEET`, `PLUS`, `OWNER`, `STAFF`, or a cap field.

- Free. Up to 5 cars. You run the office. No extra staff logins. Listed in the catalog. No featured cars. No deals. No campaigns.
- Fleet. Up to 25 cars. Up to 3 extra staff logins. Listed in the catalog. Feature 1 car. Run 2 deals. Run 1 campaign.
- Plus. Up to 100 cars. Up to 10 extra staff logins. Listed in the catalog. Feature up to 5 cars. Run up to 10 deals. Run up to 2 campaigns.
- See plans
- Upgrade to Fleet to add more cars.
- Upgrade to Fleet to add staff logins.
- Upgrade to Fleet to feature a car.
- Upgrade to Fleet to create a deal.
- Upgrade to Fleet to run a campaign.
- Upgrade to Plus to add more cars.
- Upgrade to Plus to feature more cars.
- Upgrade to Plus to create more deals.
- Upgrade to Plus to run more campaigns.
- Need more cars or staff? Contact RentFlow for additional limits.
- At the car limit on Plus: You've reached the car limit on your plan. Contact RentFlow to add more.
- At the staff limit on Plus: You've reached the staff limit on your plan. Contact RentFlow to add more.
- At the featured-car limit on Plus: You've reached the featured-car limit on your plan. Contact RentFlow to add more.
- At the deal limit on Plus: You've reached the deal limit on your plan. Contact RentFlow to add more.
- At the campaign limit on Plus: You've reached the campaign limit on your plan. Contact RentFlow to add more.
- Payment in this cut: Pay RentFlow in cash. RentFlow will update your plan after payment.
- Billing period labels: Monthly. Every 6 months. Yearly.
- Paid until: Your plan is paid until {date}.
- Grace: Pay RentFlow in cash by {date} to keep this plan.
- Paywall title: Plan payment overdue
- Paywall body: Pay RentFlow in cash to restore the office. A late fee applies after the grace period.
- Public page title: Plans for agencies
- Public page line: Clients rent for free. Agencies pick a plan.
- Create an agency
- Deal line for the client: Deal price. Was, then the normal price.

The office still shows every feature, including the form. A locked feature does not disappear from the nav.

While the plan does not allow the action, that button uses the premium color and a diamond icon. The premium color is not the normal primary button color. The form stays filled and visible. Submitting, or pressing the premium button, does not save. It opens a dialog with the matching upgrade line, See plans, and Close.

On Plus at a limit, the same dialog shows the Contact RentFlow line. There is no further upgrade.

After RentFlow sets a plan that allows the action, and the count is under the new limit, the button returns to the normal style. The diamond and the premium color go away. The action works. No leftover lock.

## Data

This cut changes Postgres. Add the columns and tables in `@rentflow/database`, write a Drizzle migration, and apply it with `pnpm db:migrate`. Existing agencies backfill to `FREE` with an empty `vehicle_cap`, an empty `billing_cycle`, and an empty `plan_ends_at`. Do not invent a second database.

Add `agencies.plan`: `FREE`, `FLEET`, or `PLUS`. Default `FREE`. Check constraint on those three values.

Add nullable `agencies.billing_cycle`: `MONTHLY`, `SEMIANNUAL`, or `YEARLY`. Empty on Free. Check constraint on those three values or empty.

Add nullable `agencies.plan_ends_at`. Empty on Free. Set when the owner starts or extends `FLEET` or `PLUS`.

Add nullable `agencies.vehicle_cap`. Empty means the plan cap. Set only when RentFlow raises the limit past Plus. Check: empty, or an integer above 100.

Add `agency_payments`: `id`, `agency_id`, `amount_cents`, `currency` (`DOP` only), `kind` (`PLAN`, `BOOST`, `CAMPAIGN`, or `LATE_FEE`), `paid_at`, `used_at`, `recorded_by` (owner user id), `created_at`. Empty `used_at` means the payment is unused. `amount_cents` is a positive integer. Restrict delete on agency and on `recorded_by`. No card fields. No invoice number. No NCF.

Add `vehicle_boosts`: `id`, `agency_id`, `vehicle_id`, `payment_id`, `starts_at`, `ends_at`, `created_at`. `ends_at` is after `starts_at`. Restrict delete on agency, vehicle, and payment.

Add `vehicle_deals`: `id`, `agency_id`, `vehicle_id`, `percent_off`, `starts_at`, `ends_at`, `created_at`. `percent_off` is 1 to 90. `ends_at` is after `starts_at`. Restrict delete on agency and vehicle. No payment id.

Add `agency_campaigns`: `id`, `agency_id`, `payment_id`, `starts_at`, `ends_at`, `created_at`. `ends_at` is after `starts_at`. Restrict delete on agency and payment.

Foreign keys stay restrict. The API stays the only writer.

## API

Owner routes, same role gate as `/owner/*`:

- `POST /owner/agencies/:id/payments` — body `amountCents`, `kind` (`PLAN`, `BOOST`, `CAMPAIGN`, or `LATE_FEE`), `paidAt`. Currency is `DOP`. Unknown agency is `404`. Amount not a positive integer is `400`.
- `GET /owner/agencies/:id` also returns `plan`, `billingCycle`, `planEndsAt`, and `billingStatus`.
- `GET /owner/agencies/:id/payments` — that agency's cash payments, newest first.
- `PATCH /owner/agencies/:id/plan` — body `plan`, optional `vehicleCap`. `vehicleCap` only when `plan` is `PLUS` and the number is above 100. Otherwise `400`. Setting `FLEET` or `PLUS` with no `billing_cycle` is `400`. An upgrade, a higher `vehicleCap`, or extending the same paid plan, takes the oldest unused `PLAN` payment on that agency and sets `used_at`. If the agency is past due, that restore also takes the oldest unused `LATE_FEE` payment. A downgrade to `FREE` needs no payment, clears `plan_ends_at`, and lifts the paywall. The same plan and cap, with the period still current, needs no payment and does not move `plan_ends_at`. No unused `PLAN` payment on an upgrade or extension is `409`. No unused `LATE_FEE` payment on a past-due restore is `409`.
- `POST /owner/vehicles/:id/boosts` — body `startsAt`, `endsAt`. Agency must be `FLEET` or `PLUS`. `FREE` is `409`. At the boost limit is `409 PLAN_LIMIT`. Takes the oldest unused `BOOST` payment, sets `used_at`, and stores that `payment_id`. Unknown vehicle is `404`. No unused `BOOST` payment is `409`.
- `DELETE /owner/boosts/:id` — removes a boost. The payment row stays. Unknown id is `404`.
- `POST /owner/agencies/:id/campaigns` — body `startsAt`, `endsAt`. Agency must be `FLEET` or `PLUS`. `FREE` is `409`. At the campaign limit is `409 PLAN_LIMIT`. Takes the oldest unused `CAMPAIGN` payment, sets `used_at`, and stores that `payment_id`. Unknown agency is `404`. No unused `CAMPAIGN` payment is `409`.
- `DELETE /owner/campaigns/:id` — removes a campaign. The payment row stays. Unknown id is `404`.

Agency office:

- `GET /agencies/me` adds `plan`, `billingCycle`, `planEndsAt`, `billingStatus` (`CURRENT`, `GRACE`, or `PAST_DUE`), `vehicleCount`, `vehicleCap`, `staffCount`, `staffCap`, `boostCount`, `boostCap`, `dealCount`, `dealCap`, `campaignCount`, `campaignCap`. `FREE` returns empty cycle and end date, and `CURRENT`.
- `PATCH /agencies/me/billing-cycle` — body `billingCycle`. Agency `AGENCY` or agency `STAFF` only. Unknown value is `400`. This does not change the plan or `planEndsAt`.
- While `PAST_DUE`, every other agency office route returns `403 PLAN_PAST_DUE`.
- Creates that would pass the cap return `409 PLAN_LIMIT` before any other write.
- `GET /deals`, `POST /deals`, `PATCH /deals/:id`, `DELETE /deals/:id` — that agency's deals. Body: `vehicleId`, `percentOff`, `startsAt`, `endsAt`. Another agency's deal is `404`.

`GET /vehicles/catalog` sorts an active boost first, then cars from an agency with an active campaign, then the current order. The payload does not say that a row is boosted or campaigned. An active deal adds `dealDailyRate` and keeps `dailyRate`.

`GET /agencies` lists agencies with an active campaign first. The payload does not say that an agency is on a campaign.

`POST /reservations` uses the deal daily rate when the start date falls inside an active deal. The stored `totalCost` is that deal total.

## Web

Create the public plans page. Add `/plans`. No login. Layout follows [plans-and-pricing-page-guide.md](plans-and-pricing-page-guide.md), with RentFlow rules below. It shows Free, Fleet, and Plus with the copy above as scannable limits: cars, staff, featured cars, deals, and campaigns. Fleet is marked most popular. A billing-period selector shows Monthly, Every 6 months, and Yearly. It does not change a price, because prices are not stored. A compare table lists the same limits. An FAQ covers cash payment, no client charge, starting on Free, period changes, grace, and Contact RentFlow. The page shows the cash payment line and Contact RentFlow for additional limits. It links to agency signup. It does not take a card and it does not change a plan. `/login`, `/register`, `/terms`, and `/privacy` link to `/plans`.

Create the agency plan page. Add `/plan` to the office routes. It shows the current plan, the billing period picker, the paid-until line, cars used, staff used, featured cars used, deals used, campaigns used, the three plan cards, a compare table, and the cash payment line, all in the copy above. The picker saves Monthly, Every 6 months, or Yearly. A cycle change applies at the next period start. It does not take a card and it does not change the plan. Contact RentFlow is the only action for a larger limit. During grace, `/plan` shows the grace line. When the agency is past due, every office route including `/plan` shows the paywall. Staff can still log out. `/plan` stays signed-in. `/plans` is the public showcase.

Create the deals page. Add `/deals` to the office nav. Agency staff list, create, edit, and end deals there. A campaign is not created on this page. The agency pays RentFlow in cash, and RentFlow starts the campaign.

The settings page is `/profile`, labeled Settings. Add a See plans action there. It opens `/plan`. Settings stays the account and agency contact page. The plan cards live on `/plan`.

Show every office feature on every plan. Do not hide Vehicles, Users, featured cars, deals, or campaigns from the nav. Keep the form on screen.

A locked action uses a premium button: distinct color and a diamond icon. The try opens the upsell dialog. It does not save.

- Free on `/users`: keep the staff form visible. Add staff is a premium button. The dialog says Upgrade to Fleet to add staff logins.
- Free at 5 cars, or Fleet at 25 cars, on `/vehicles`: keep the add form visible. Add car is a premium button. The dialog says the matching upgrade line.
- Free: feature car is a premium button. The dialog says Upgrade to Fleet to feature a car.
- Fleet at 1 featured car: feature another car is a premium button. The dialog says Upgrade to Plus to feature more cars.
- Free on `/deals`: keep the deal form visible. Create deal is a premium button. The dialog says Upgrade to Fleet to create a deal.
- Fleet at 2 deals: create another deal is a premium button. The dialog says Upgrade to Plus to create more deals.
- Free: campaign stays visible. The campaign action is a premium button. The dialog says Upgrade to Fleet to run a campaign.
- Fleet at 1 campaign: the dialog says Upgrade to Plus to run more campaigns.
- Plus at the car, staff, featured-car, deal, or campaign limit: the dialog says the Contact RentFlow line. No further upgrade.

The dialog has See plans and Close. See plans opens `/plan`. At `lg+` the dialog is a centered alert. Below `lg` it is a bottom sheet.

When the agency plan allows the action, that button is a normal button. No diamond, no premium color, no dialog.

Update `/owner/agencies/:id`. That page already exists in the owner cut. Add the cash payment form, the payment list, the plan control, the billing period, the paid-until date, the billing status, the boost list, and the campaign list for that agency. The form records cash already received, including a late fee. Extending the same paid plan uses that plan control. It does not take a card.

Copy is Spanish by default, with English, in the existing locale files. No second shell.

## Mobile

Explore stays the home tab and shows every car. Agencies stay on their own tab. Catalog order changes. A car with an active deal shows the deal price and the normal price. No plan, no campaign label, no ad unit. Booking uses the deal price when the start date is inside the deal.

## Terms and privacy

This cut updates `/terms` and `/privacy` again, Spanish and English. This is a product plan, not legal advice.

App terms must say:

- Clients pay RentFlow nothing. The client pays the agency for the car.
- An agency may pay RentFlow for a plan, a featured car, or a campaign. In this cut that payment is cash, recorded by RentFlow.
- A paid plan is billed monthly, every 6 months, or yearly. The agency picks that period. After the paid-until date, the agency has 7 days to pay. After that, the office is locked until RentFlow records the plan cash and a late fee, or until RentFlow sets the agency back to Free.
- A deal is the agency's discount. RentFlow does not set the rental price.
- A featured car or a campaign is placement only. It does not promise bookings, and it does not change who owns the car.
- Plan limits can block a new car, staff login, deal, featured car, or campaign. Existing rows stay.
- The public plans page describes the agency plans. It is not a rental offer to clients.

Privacy must say:

- RentFlow stores the agency plan, the billing period, the paid-until date, and the cash payments RentFlow recorded for that agency, including a late fee.
- Deal prices are shown to clients. Plan, payment, boost, and campaign records are not public.

The later Azul cut updates these pages again: card payment to RentFlow, Azul as the card processor, and fiscal receipts after DGII authorization. Do not write that copy in this MVP.

## Out of scope

Azul, card billing, card dunning, invoices, NCF, e-CF, RNC, DGII, tax, a percent of the booking, guest fees, third-party ads, metering categories or reservations, deleting data on downgrade, published plan prices, a stored late-fee amount, automatic drop to Free, and the agency paying inside the app. The 7-day grace, the paywall, and an owner-typed late fee are in this cut.

## Later cut: Azul and DGII

This is the final version. It starts only after the cash MVP is live, and only after RentFlow can legally charge and invoice in the Dominican Republic.

Before any card charge:

- RentFlow has an RNC and is a DGII taxpayer.
- RentFlow is authorized to issue fiscal receipts (NCF alta) and, for electronic invoices, is a DGII emisor electrónico: digital certificate, DGII certification, e-NCF.
- RentFlow is affiliated with Azul as a merchant. Azul ecommerce and Azul recurring payments are the card path. There is no Azul product named Plus in the public Azul catalog checked Dec 2026. `PLUS` in this plan is the agency plan, not an Azul product.

Then:

- The agency pays `FLEET`, `PLUS`, a cap raise, a plan renewal, a late fee, a boost, or a campaign by card through Azul. Cash may stay as a second method the owner still records. A deal still needs no payment. The same monthly, 6-month, and yearly periods apply.
- A successful Azul charge records the payment and then applies the plan, the renewal, or the boost. A declined charge changes nothing. A declined renewal follows the same grace, paywall, and late-fee rules as unpaid cash.
- After DGII authorization, each paid charge gets the matching fiscal receipt. Until that authorization exists, Azul does not go live.
- Clients still pay RentFlow nothing. Rental money stays separate from RentFlow plan money.

Card data stays on Azul. RentFlow stores the Azul payment id, amount, currency, and status. It does not store a card number.

## Seed and tests

Seed agencies stay `FREE`. Give one seeded agency a used `PLAN` payment, `FLEET`, `MONTHLY`, a future `plan_ends_at`, a used `BOOST` payment, one boost, one deal, a used `CAMPAIGN` payment, and one campaign so catalog order and deal price are visible.

API tests cover: `FREE` blocks the 6th vehicle and the 2nd staff user, clients are not counted, a non-`AVAILABLE` vehicle still counts, downgrade keeps rows and blocks creates, a plan upgrade without a cash payment is `409`, a recorded `PLAN` payment lets the owner set `FLEET` or `PLUS` only after the agency picked a billing cycle, a cycle change does not move `plan_ends_at`, grace keeps office routes open, day 8 after `plan_ends_at` returns `403 PLAN_PAST_DUE` on office routes and still allows login and `GET /agencies/me`, restoring a past-due plan without a `LATE_FEE` payment is `409`, a `PLAN` payment plus a `LATE_FEE` payment lets the owner restore the plan, dropping a past-due agency to `FREE` needs no late fee and lifts the paywall, a boost without a `BOOST` payment is `409`, a boost on a `FREE` agency is `409`, `FLEET` blocks a 2nd active boost, `PLUS` allows 5 active boosts and blocks the 6th, `FREE` cannot create a deal, `FLEET` blocks a 3rd deal, a booking on a deal date stores the deal total, a later deal edit does not change that reservation, a campaign without a `CAMPAIGN` payment is `409`, `FLEET` blocks a 2nd campaign, catalog puts a boosted car first, then campaign cars, and does not flag either, rental revenue totals ignore the plan and the cash payments, `CLIENT` and agency staff get `403` on the owner plan and payment routes.

Web test: `/plans` opens with no token and shows Free, Fleet, and Plus. A Free office shows the staff form. Add staff opens the upgrade dialog and does not create the user. After the plan allows staff, Add staff is a normal button and the create works. A past-due office login lands on the paywall and does not open Vehicles.

## Docs after the change

Update `README.md` and `AGENTS.md` for plans, caps, cash payments, billing periods, grace, the paywall, late fees, boosts, deals, campaigns, `/plans`, `/plan`, `/deals`, the settings See plans action, upsells, the migration, and the updated `/terms` and `/privacy` copy. Update `ARCHITECTURE.md` for the new tables, the agency plan, cash payments, billing periods, grace, the paywall, deals, campaigns, `/plans`, `/plan`, `/deals`, and catalog order. Update `design/README.md` for the public plans page, the billing period picker, the paywall, premium buttons, the upsell dialog, and if the office nav or layout changes. Do not edit `Design.md`. Do not document Azul or DGII until that later cut is built.
