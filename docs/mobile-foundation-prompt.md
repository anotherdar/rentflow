Build the RentFlow CLIENT mobile app inside the existing monorepo. Do not restructure the repo.

Read these before changing code:

- `README.md` — monorepo layout, architecture, schema, API routes, commands, and principles.
- `AGENTS.md` — current domain, package boundaries, commands, and code rules. Follow it. Categories are rows (`ACTIVE` or `INACTIVE`), not a fixed enum. Do not invent domain behavior.
- `Design.md` — color, type, and the dark visual language. Required.
- `design/README.md` and `design/mobile/` — screen visuals. HTML is layout, type, and color only. It does not define behavior.

`apps/mobile` already exists as `@rentflow/mobile` (Expo SDK 58, expo ~58.1.1, React Native 0.88.1, expo-router ~58, React 19.3). It already depends on `@rentflow/shared` and is wired into pnpm and Turborepo. Extend that package. Do not rename it, do not drop the shared dependency, and do not replace it with a second app.

Use `npx rn-new@latest` only to generate the missing foundation (TypeScript, Expo Router, NativeWind, pnpm). Generate into a temp directory and merge into `apps/mobile`. Keep the current Expo SDK and React Native versions unless rn-new cannot install NativeWind and React Native Reusables on them. Do not enable Firebase, Supabase, auth templates, or extra state libraries.

Stack: React Native, Expo, TypeScript, Expo Router, NativeWind, React Native Reusables, TanStack Query, Zustand, React Hook Form, Zod, Expo SecureStore, `@gorhom/bottom-sheet` (modal), a keyboard-aware setup so the keyboard never covers an input, and i18next with Spanish (default) and English. Most UI copy is Spanish. Use pnpm and `npx expo install` for native packages. Do not add Redux, Firebase, a Supabase client, another navigator, styling system, or component library.

React Native Reusables is the only UI primitive source. Follow https://reactnativereusables.com/docs for install, NativeWind, Tailwind, path aliases, portal, theme, and each component. Add a primitive only the way those docs describe it. Do not rewrite a documented component. Use the documented button, card, input, label, dialog, alert dialog, sheet, tabs, dropdown menu, select, badge, checkbox, switch, separator, avatar, skeleton, and toast. App screens stay under `features/`. If the docs and an older NativeWind example disagree, follow the docs for the NativeWind version in this app.

Styling is Tailwind through NativeWind `className`. Spacing, color, type, layout, borders, and flex all go in `className`. Do not use `style={{}}` or `StyleSheet.create` for anything Tailwind can express. `StyleSheet` is allowed only when Tailwind cannot do the job, such as a native prop with no class. Do not theme those leftovers with a second styling system.

Visuals:

- Tokens come from `Design.md`: surfaces `#121212` and `#1E1E1E`, primary `#FFAA00` only for primary actions, no drop shadows, Space Grotesk headings, Geist body, Space Mono for ids and money. Map those tokens through the Tailwind theme from the Reusables docs.
- Each route below must match its HTML file in `design/mobile/` for layout, hierarchy, spacing, and color. Do not invent a different look. Do not copy the web admin.
- `design/backoffice/` is out of scope.
- The screen must feel native. Placeholder routes still use the matching reference. They do not call the API.

Route placeholders, one visual source each:

- `app/index.tsx` — `design/mobile/splash_screen/code.html`
- `app/(auth)/onboarding.tsx` — `onboarding_slide_1_browse_fleet`, `onboarding_slide_2_instant_booking`, `onboarding_slide_3_digital_contracts`
- `app/(auth)/login.tsx` — `design/mobile/sign_in/code.html`
- `app/(auth)/register.tsx` — `design/mobile/create_account/code.html`
- `app/(auth)/index.tsx` — `design/mobile/login_register/code.html`
- `app/(app)/(tabs)/explore.tsx` — `design/mobile/vehicle_catalog/code.html`
- `app/(app)/(tabs)/contracts.tsx` — `design/mobile/my_contracts_rentals/code.html`
- `app/(app)/(tabs)/profile.tsx` — `design/mobile/user_profile/code.html`
- `app/(app)/(tabs)/settings.tsx` — `design/mobile/app_settings/code.html`
- `app/(app)/vehicles/[id].tsx` and `app/(app)/reservations/create.tsx` — `design/mobile/vehicle_reservation/code.html`
- `app/(app)/contracts/[id].tsx` — `design/mobile/digital_contract_signature/code.html`
- `app/(app)/profile/password.tsx` — `design/mobile/change_password/code.html`
- unmatched routes — `design/mobile/not_found/404_not_found_mobile.html`

Settings is where the language switch lives. No admin area.

The app may depend on `@rentflow/shared` only. It must not depend on `@rentflow/database`, `apps/web`, or `apps/api` source. Import domain types from `@rentflow/shared`. Do not copy them. Do not put mobile-only types in shared.

Shared types to use later: `PublicUser`, `AuthResult`, `Vehicle`, `VehicleCategory`, `Reservation`, `ReservationVehicle`, `Contract`, `ContractSummary`, `ApiErrorBody`, `UserRole`, `Currency`, `VehicleStatus`, `VehicleCategoryStatus`, `ReservationStatus`. Date and price rules live in shared: `parseIsoDate`, `utcToday`, `validateReservationDates`, `calculateTotalCost`. Money is integer cents. Currencies are `DOP` and `USD`. A reservation copies the vehicle currency. The client never sends `totalCost` or `currency`.

API prefix is `/api/v1`. Base URL comes from an env var, documented in an example env file. Do not hardcode localhost, `127.0.0.1`, or a production host. Auth header is `Authorization: Bearer <accessToken>`. There is no refresh token. A `401` clears SecureStore and returns to login. Errors are `{ error: { code, message, details? } }`. A missing or bad token is `401`. The wrong role is `403`. A client reading another user's reservation or contract gets `404`.

`imageUrl`, `documentUrl`, and `pdfUrl` are API paths (for example `/api/v1/vehicles/:id/image`). Prefix them with the API origin. Private buckets are `vehicles`, `documents`, `licenses`, `signatures`, and `contracts`. The API stores the file and returns its own URL. Do not call Supabase or Storage from the app.

This app is `CLIENT` only. Do not call or stub admin routes: user CRUD, vehicle create/update/delete, vehicle-category list/create/update/delete, reservation approve, reject, or status changes.

Client contract, for the API layer only. Do not implement these calls yet. The route list in `README.md` is the map:

- `POST /auth/register` `{ fullName, email, password (min 8), phone? }` -> `201` `AuthResult`. Role is always `CLIENT`.
- `POST /auth/login` `{ email, password }` -> `200` `AuthResult`.
- `GET /users/me`, `PATCH /users/me` `{ fullName }`, `PATCH /users/me/password` `{ currentPassword, newPassword }` -> `204`.
- `POST /users/me/document` multipart field `document` (PNG, JPEG, WEBP).
- `GET /users/:id/document` for the signed-in user.
- `GET /vehicles` and `GET /vehicles/:id` are public. Optional query `status=AVAILABLE|RENTED|MAINTENANCE`. `GET /vehicles/:id/image` is public.
- `Vehicle.categoryId` is a string. The category API is admin-only, so the client must not fetch category names.
- `POST /reservations` `{ vehicleId, startDate, endDate }` as `YYYY-MM-DD`. `CLIENT` only. Start is today or later (UTC). End is at least one day after start. The vehicle must be `AVAILABLE`, and the range must not overlap a `PENDING`, `APPROVED`, or `ACTIVE` reservation. The row is stored as `PENDING` in the vehicle currency. Server sets `totalCost`.
- `GET /reservations` and `GET /reservations/:id` return only the signed-in client's rows. List may filter by status.
- Reservation includes `vehicle { licensePlate, brand, model, dailyRate }`. Statuses: `PENDING`, `APPROVED`, `ACTIVE`, `COMPLETED`, `CANCELLED`. `PENDING`, `APPROVED`, and `ACTIVE` block the vehicle. Only an admin moves those statuses.
- `POST /contracts` multipart: `reservationId`, `driverLicense` (PNG, JPEG, WEBP, or PDF), `signature` (PNG or JPEG). `CLIENT` only. The reservation must be `APPROVED`. One contract per reservation.
- `GET /contracts` returns `ContractSummary[]` for the signed-in user. Optional `reservationId` filter. Summaries have no base64.
- `GET /contracts/:id` returns `Contract` (includes `driverLicenseBase64` and `signatureBase64`) for the owner, else `404`.
- `GET /contracts/:id/pdf` returns `application/pdf`.

State split:

- TanStack Query owns server state: vehicles, reservations, contracts, profile, and auth responses. Access it only through feature hooks (`useVehicles`, `useReservation`, `useLogin`, and the same pattern for the rest). Do not store those responses in Zustand.
- Zustand owns client global state: access token presence, the signed-in user id and role after login, locale (`es` default, `en`), and UI that must survive navigation. Read it with selector hooks. Do not call `getState()` during render.
- Local `useState` is only for state that one component owns.

Hooks:

- A component renders. Data loading, mutations, forms, SecureStore, and derived session state live in hooks under `features/<name>/` or `lib/`.
- Use React Hook Form and Zod inside those hooks. Call hooks at the top level, in the same order, never inside conditions, loops, or callbacks. List real dependencies. Do not disable the hooks lint rules.
- Do not add Redux. Do not duplicate a query result into a Zustand slice.

Do not build auth, vehicles, reservations, contracts, uploads, signatures, or PDF viewing in this task. Visual placeholders only.

Folder shape: `app/`, `components/ui/`, `features/{auth,vehicles,reservations,contracts,profile,settings}/`, `lib/{api,query,storage,i18n,store}/`, `assets/`, `global.css`.

Run commands from the repo root, as in `README.md`. Node is pinned in `mise.toml`. Package manager is pnpm. Verify: `pnpm install`, workspace resolution, a type import from `@rentflow/shared`, typecheck, lint, Expo starts, Expo Router loads, NativeWind applies, one documented Reusables component renders, layout and color come from `className` and match `Design.md` plus the matching `design/mobile` file, the bottom sheet modal opens, a focused input stays above the keyboard, Spanish is the default and English switches, Zustand is read through a selector hook, feature logic lives in hooks, and Turbo sees `@rentflow/mobile`.

Change only the files this task needs. Match the style of the file you edit. Do not commit `.env` files.

Report: rn-new options, Expo SDK, React Native, NativeWind, the Reusables docs steps you followed, which `design/mobile` file each route follows, dependencies added, directory tree, monorepo edits, and verification results.
