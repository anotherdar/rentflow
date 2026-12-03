Build the RentFlow CLIENT mobile app inside the existing monorepo. Do not restructure the repo.

Read these before changing code:

- `README.md` — monorepo layout, architecture, schema, API routes, commands, and principles.
- `AGENTS.md` — current domain, package boundaries, commands, and code rules. Follow it. Categories are rows (`ACTIVE` or `INACTIVE`), not a fixed enum. Do not invent domain behavior.
- `Design.md` — color, type, and the dark visual language. Required.
- `design/README.md` and `design/mobile/` — screen visuals. HTML is layout, type, and color only. It does not define behavior.
- https://docs.expo.dev/router/advanced/protected/ — client-side route guards. Required.
- https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/ — native splash and home-screen icon. Required.

`apps/mobile` already exists as `@rentflow/mobile` (Expo SDK 58, expo ~58.1.1, React Native 0.88.1, expo-router ~58, React 19.3). It already depends on `@rentflow/shared` and is wired into pnpm and Turborepo. Extend that package. Do not rename it, do not drop the shared dependency, and do not replace it with a second app.

Use `npx rn-new@latest` only to generate the missing foundation (TypeScript, Expo Router, NativeWind, pnpm). Generate into a temp directory and merge into `apps/mobile`. Keep the current Expo SDK and React Native versions unless rn-new cannot install NativeWind and React Native Reusables on them. Do not enable Firebase, Supabase, auth templates, or extra state libraries.

Stack: React Native, Expo, TypeScript, Expo Router, NativeWind, React Native Reusables, TanStack Query, Zustand, React Hook Form, Zod, Expo SecureStore, React Native Reanimated, `react-native-gesture-handler`, `@gorhom/bottom-sheet` (modal), a keyboard-aware setup so the keyboard never covers an input, and i18next with Spanish (default) and English. Most UI copy is Spanish. Use pnpm and `npx expo install` for native packages. Do not add Redux, Firebase, a Supabase client, another navigator, styling system, component library, or a second animation library. `apps/mobile` already depends on `react-native-reanimated` 4.7.1 and `react-native-worklets` 0.13.0. Keep those versions. If rn-new adds Reanimated, do not upgrade or duplicate it.

React Native Reusables is the only UI primitive source. Follow https://reactnativereusables.com/docs for install, NativeWind, Tailwind, path aliases, portal, theme, and each component. Add a primitive only the way those docs describe it. Do not rewrite a documented component. Use the documented button, card, input, label, dialog, alert dialog, sheet, tabs, dropdown menu, select, badge, checkbox, switch, separator, avatar, skeleton, and toast. App screens stay under `features/`. If the docs and an older NativeWind example disagree, follow the docs for the NativeWind version in this app.

Styling is Tailwind through NativeWind `className`. Spacing, color, type, layout, borders, and flex all go in `className`. Do not use `style={{}}` or `StyleSheet.create` for anything Tailwind can express. `StyleSheet` is allowed only when Tailwind cannot do the job, such as a native prop with no class. `style` is also allowed for Reanimated `useAnimatedStyle`, `entering`, and `exiting`. Those styles may set opacity, transform, or backgroundColor only. Do not theme those leftovers with a second styling system.

Visuals:

- Tokens come from `Design.md`: surfaces `#121212` and `#1E1E1E`, primary `#FFAA00` only for primary actions, no drop shadows, Space Grotesk headings, Geist body, Space Mono for ids and money. Map those tokens through the Tailwind theme from the Reusables docs. Load the three fonts with `expo-font` before the first screen. Keep the native splash up until those fonts are loaded, then hide it.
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

Follow https://docs.expo.dev/router/advanced/protected/. Guard with `Stack.Protected` on the root stack. SDK 58: set `redirectTo`. `(app)` is available only when a token is in SecureStore, and a failed guard goes to `/login`. `(auth)` is available only when there is no token, and a failed guard goes to `/explore`. `app/index.tsx` stays outside both guards so the splash can run, then it replaces into the allowed group. Declare each screen once. Read the token with a selector hook. Do not add a second redirect in an effect. This guard is client-side only. The API still returns `401`.

Follow https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/. The icons already exist under `apps/mobile/assets/images/`. Point `apps/mobile/app.config.ts` at them. Do not redraw or replace the files.

- `icon.png` is `icon` and `ios.icon.light`. `icon-dark.png` is `ios.icon.dark`. `icon-tinted.png` is `ios.icon.tinted`.
- `splash-icon.png` is the splash image. `splash-icon-dark.png` is the dark splash image. Background is `#121212`.
- `android-foreground.png` is `android.adaptiveIcon.foregroundImage`. `android-monochrome.png` is `android.adaptiveIcon.monochromeImage`. Adaptive background is `#121212`.

Call `SplashScreen.preventAutoHideAsync()` before the first render and `SplashScreen.hideAsync()` after the fonts load. The designed splash route is separate and still matches `design/mobile/splash_screen/code.html`. Do not treat Expo Go or a dev client as proof of the native splash.

Motion comes from `Design.md`. Use Reanimated only. Do not import `Animated` from `react-native`. Do not add Moti. Two timings, both `withTiming`, delay 0. No springs, bounce, loops, pulses, or layout animations.

- State change: 100ms, `Easing.bezier(0, 0, 0.58, 1)`. Presses and filter pills change color or opacity.
- Surface enter and exit: 180ms, `Easing.bezier(0.2, 0, 0, 1)`. Screen roots and list rows fade. Onboarding moves on the x axis.

Put both timings in `lib/motion.ts` and import them. Do not add a third duration. `@gorhom/bottom-sheet` owns sheet motion. Do not wrap the sheet in another enter animation. Honor reduce motion with duration 0 and no translate. Read that flag outside the worklet. Worklets stay on the UI thread: no fetches, SecureStore, Zustand writes, or navigation inside one.

`import "react-native-reanimated"` from the root layout. `babel-preset-expo` already includes the worklets plugin. Do not add a second plugin. `react-native-gesture-handler` wraps the root so the sheet and touch-driven motion work.

Animate when a surface appears or a control changes state: splash mark, then the route replaces; onboarding between its three references; auth and app pushes fade once; catalog rows fade in once with no stagger; reservation, contract, password, profile, and settings fade once; language and other toggles use the 100ms change. Skeletons do not pulse. Text does not reflow.

The app depends on `@rentflow/shared` and `@rentflow/client`. It must not depend on `@rentflow/database`, `apps/web`, or `apps/api` source. Import domain types from `@rentflow/shared`. Do not copy them. Do not put mobile-only types in shared. Do not add a second HTTP client, query key, or React Query hook. `@tanstack/react-query` stays a direct dependency because `@rentflow/client` peers it.

Shared types to use later: `PublicUser`, `AuthResult`, `Vehicle`, `VehicleCategory`, `Reservation`, `ReservationVehicle`, `Contract`, `ContractSummary`, `ApiErrorBody`, `UserRole`, `Currency`, `VehicleStatus`, `VehicleCategoryStatus`, `ReservationStatus`. Date and price rules live in shared: `parseIsoDate`, `utcToday`, `validateReservationDates`, `calculateTotalCost`. Money is integer cents. Currencies are `DOP` and `USD`. A reservation copies the vehicle currency. The client never sends `totalCost` or `currency`.

HTTP goes through `@rentflow/client`. Wrap the tree in `QueryClientProvider` from `createQueryClient` and `RentflowClientProvider`. Pass `baseUrl` from an env var documented in an example env file, `getToken` from SecureStore, and `onUnauthorized`. Do not hardcode localhost, `127.0.0.1`, or a production host. There is no refresh token. `onUnauthorized` clears SecureStore and returns to login. Read images and documents with `useMediaUrl`. Do not prefix URLs in the app. Do not call Supabase or Storage.

This app is `CLIENT` only. Do not call or stub admin hooks from the package: user CRUD, categories, vehicle create/update/delete, reservation approve, reject, or status changes. `Vehicle.categoryId` is a string. Do not fetch category names. The route list in `README.md` is the map. A call the package does not export yet belongs in `@rentflow/client`, not in `apps/mobile`. This task does not add those calls.

Start is today or later (UTC). End is at least one day after start. Server sets `totalCost`. A missing or bad token is `401`. The wrong role is `403`. A client reading another user's reservation or contract gets `404`.

State split:

- TanStack Query owns server state. Read and change it only through hooks exported by `@rentflow/client` (`useVehicles`, `useLogin`, `useMe`, `useContracts`, and the same pattern for the rest). Do not store those responses in Zustand. Do not wrap an existing client hook in a second query.
- Zustand owns client global state: access token presence, the signed-in user id and role after login, locale (`es` default, `en`), and UI that must survive navigation. Read it with selector hooks. Do not call `getState()` during render.
- Local `useState` is only for state that one component owns.

Hooks:

- A component renders. Data loading, mutations, forms, SecureStore, and derived session state live in hooks under `features/<name>/` or `lib/`.
- Use React Hook Form and Zod inside those hooks. Call hooks at the top level, in the same order, never inside conditions, loops, or callbacks. List real dependencies. Do not disable the hooks lint rules.
- Do not add Redux. Do not duplicate a query result into a Zustand slice. A feature hook may call a `@rentflow/client` hook and add form or screen state. It does not reimplement the request.

Do not build auth, vehicles, reservations, contracts, uploads, signatures, or PDF viewing in this task. Visual placeholders only.

Folder shape: `app/`, `components/ui/`, `features/{auth,vehicles,reservations,contracts,profile,settings}/`, `lib/{storage,i18n,store}/`, `lib/motion.ts`, `assets/`, `global.css`. No `lib/api` and no `lib/query`.

Run commands from the repo root, as in `README.md`. Node is pinned in `mise.toml`. Package manager is pnpm. Verify: `pnpm install`, workspace resolution, a type import from `@rentflow/shared`, a hook import from `@rentflow/client`, `RentflowClientProvider` mounted with an env base URL, a signed-out open of an `(app)` route lands on `/login`, a signed-in open of `/login` lands on `/explore`, the native splash stays until fonts load, typecheck, lint, Expo starts, Expo Router loads, NativeWind applies, one documented Reusables component renders, layout and color come from `className` and match `Design.md` plus the matching `design/mobile` file, a screen fades in at 180ms, a press responds at 100ms, reduce motion skips the translate, the bottom sheet modal opens on its own motion, a focused input stays above the keyboard, Spanish is the default and English switches, Zustand is read through a selector hook, feature logic lives in hooks, and Turbo sees `@rentflow/mobile`.

Change only the files this task needs. Match the style of the file you edit. Do not commit `.env` files.

Report: rn-new options, Expo SDK, React Native, NativeWind, Reanimated and worklets versions, the Reusables docs steps you followed, which `design/mobile` file each route follows, the protected guards and where they redirect, the splash and icon config, which screens use the 100ms and 180ms timings, dependencies added, directory tree, monorepo edits, and verification results.
