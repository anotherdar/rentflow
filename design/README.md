# Design

HTML references for the RentFlow app. Visual source only — these files do not define behavior.

Tokens, type, color, and motion live in [`../Design.md`](../Design.md). Do not edit that file.

- `backoffice/` — admin back office screens, including platform owner screens.
- `backoffice/public_plans/` — public `/plans` page. No login. Free, Fleet, and Plus with no prices. Links to agency signup.
- `backoffice/agency_plan/`, `backoffice/agency_deals/`, `backoffice/agency_campaigns/` — agency office plan, deals, and campaigns. Office nav adds Deals and Campaigns. Plan is opened from Settings with See plans. Campaigns stay visible on the campaigns screen.
- `mobile/` — client app screens.

Open [`index.html`](index.html) in a browser to review layout, type, and color. The same index publishes to GitHub Pages. Implementation lives in `apps/web` and `apps/mobile`.

The index has a **Not implemented yet** section for multi-agency, platform owner, and agency billing refs. Those HTML files are visual source only until the apps ship them.

## Web responsive

Web app only. Compact is `max-width: 1023px`. `lg` (1024px) and up is desktop. Layouts switch with Tailwind breakpoints.

- Shell: sidebar at `lg+` (collapse stored as `rentflow.sidebar-collapsed`). Below `lg`, top bar, slide-over nav, and bottom bar.
- Lists: `ResponsiveRecords`. Stacked cards at every width. Its table needs 1024px of space, and the shell caps page content at `max-w-5xl` (960px after padding), so the table never shows.
- At `lg+`, create, edit, detail, and any multi-field panel use `Dialog` with `layout="drawer"`. Centered modals are only for alerts (`ConfirmDialog`) and the vehicle photo preview.
- Contract detail is not a dialog. It is an inline panel beside the list at `xl` and below the list on smaller widths.
- Below `lg`, forms, dialog detail, alerts, and the photo preview are bottom sheets. No side drawer and no centered modal.

```mermaid
flowchart TB
  width{viewport}
  width -->|lg+| desk[sidebar + cards + drawer Dialog]
  width -->|compact| mob[top bar + cards + bottom sheets]
```
