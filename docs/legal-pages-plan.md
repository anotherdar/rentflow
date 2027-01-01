# App terms and privacy pages

This is a product plan, not legal advice. Rental terms stay the agency rules for renting a vehicle. They live on `rental_terms`, admins edit them on web Ajustes, and clients see them only when they sign. They are not these pages.

These pages cover use of the RentFlow apps and how personal data is handled. [data-protection-plan.md](data-protection-plan.md) already shipped: register checkbox, `privacyAcceptedAt`, license hold, and account close.

## Source of truth

- Web `/terms` and `/privacy` are the only copy. Spanish and English live in the web locale files.
- Mobile `/terms` and `/privacy` load those URLs in a WebView. An update on the web shows in the app on the next open.
- The app passes `embed=1` and `lang=es` or `lang=en`. Embed hides the web header. The native back button stays.
- `EXPO_PUBLIC_WEB_URL` is the web origin. The app stays Android and iOS only. This is not Expo web.

## Out of scope

Changing `GET /rental-terms`, a CMS, cookies banners, analytics, and duplicating the legal body in the mobile locale files.

## Call sites

- `apps/web/src/features/legal/legal-page.tsx` and `/terms`, `/privacy` on the web router.
- `apps/mobile/features/settings/legal-screen.tsx`, `apps/mobile/lib/web-url.ts`, and `EXPO_PUBLIC_WEB_URL`.
- Web login and `/profile` link to `/terms` and `/privacy`.
- Mobile login, register, auth gate, and Settings open `/terms` and `/privacy`.

## Tests

- `/terms` and `/privacy` render with no token.
- Embed hides the web header and honors `lang`.
- Mobile builds the embed URL from the web origin.

## Open

- Replace `[OWNER INPUT REQUIRED]` on `/terms` and `/privacy` with the real legal name, contact email, hosting region, prices, refund rules, and age rules before a public store listing.
- Production web URL for store listings and for `EXPO_PUBLIC_WEB_URL`.
- Audit notes live in `legal/audit/`.

## Docs after the change

Update `README.md` and `AGENTS.md` with the public web routes, the WebView, and `EXPO_PUBLIC_WEB_URL`. Update `ARCHITECTURE.md` for the web and mobile route maps.
