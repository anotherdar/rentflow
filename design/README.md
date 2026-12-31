# Design

HTML references for the RentFlow app. Visual source only — these files do not define behavior.

Tokens, type, color, and motion live in [`../Design.md`](../Design.md). Do not edit that file.

- `backoffice/` — admin back office screens, including platform owner screens.
- `backoffice/public_plans/` — public `/plans` page. No login. Free, Fleet, and Plus with no prices. Billing period selector, plan cards, compare table, FAQ, and a create-agency CTA. Fleet is marked most popular.
- `backoffice/agency_plan/` — agency office plan. Current plan, period picker, paid-until date, usage, plan cards, and a compare table. Plan is opened from Settings with See plans.
- `backoffice/agency_plan_grace/` — same plan page during the 7-day grace. Office still works. Shows the pay-by date.
- `backoffice/agency_paywall/` — past-due office lock. Staff can sign in, then this page replaces every office route. Sign out stays available.
- `backoffice/agency_deals/`, `backoffice/agency_campaigns/` — agency office deals and campaigns. Office nav adds Deals and Campaigns. Campaigns stay visible on the campaigns screen.
- Locked office actions use a premium button (`on-primary-container` fill and a diamond icon). The form stays filled and visible. Pressing the premium button does not save. It opens an upsell dialog with the upgrade line, See plans, and Close. At `lg+` the dialog is a centered alert. Below `lg` it is a bottom sheet. See plans opens the agency plan screen.
- `mobile/` — client app screens. Explore shows every car. A new Agencies tab lists agencies.

Open [`index.html`](index.html) in a browser to review layout, type, and color. The same index publishes to GitHub Pages. Implementation lives in `apps/web` and `apps/mobile`.

The index has a **Not implemented yet** section for platform owner refs that are still visual only. Agency billing screens (`/plans`, `/plan`, paywall, deals, campaigns, premium buttons, and the upsell dialog) are in the apps. Multi-agency screens are in the apps.

## Web responsive

Web app only. Compact is `max-width: 1023px`. `lg` (1024px) and up is desktop. Layouts switch with Tailwind breakpoints.

- Shell: sidebar at `lg+` (collapse stored as `rentflow.sidebar-collapsed`). Below `lg`, top bar, slide-over nav, and bottom bar.
- Lists: `ResponsiveRecords`. Stacked cards at every width. Its table needs 1024px of space, and the shell caps page content at `max-w-5xl` (960px after padding), so the table never shows.
- At `lg+`, create, edit, detail, and any multi-field panel use `Dialog` with `layout="drawer"`. Centered modals are only for alerts (`ConfirmDialog`), the upsell dialog, and the vehicle photo preview.
- Contract detail is not a dialog. It is an inline panel beside the list at `xl` and below the list on smaller widths.
- Below `lg`, forms, dialog detail, alerts, the upsell dialog, and the photo preview are bottom sheets. No side drawer and no centered modal.

```mermaid
flowchart TB
  width{viewport}
  width -->|lg+| desk[sidebar + cards + drawer Dialog]
  width -->|compact| mob[top bar + cards + bottom sheets]
```
