# Vendors and transfers

Env names only. No secret values.

## Used at runtime

### Supabase Postgres and Storage

- Evidence: `apps/api/.env.example` (`DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`), `packages/database/src/client.ts`, `apps/api/src/modules/media/object-store.ts`, `README.md`.
- Data: all app tables and private files.
- Region: not in the repo. `.env.example` uses `aws-0-[region]`.
- DPA and backup location: unknown.

### Google Fonts

- Evidence: `apps/web/index.html`, `apps/web/nginx.conf`.
- Data: browser request (IP, user agent, font CSS). No account payload.
- Mobile legal WebView loads the web origin, so the same request can occur there.
- Mobile app fonts are bundled (`@expo-google-fonts/*`).

## Not used

- Supabase Auth, PostgREST, Realtime: unused transitives of `supabase-js`.
- Email, SMS, push, maps, analytics, crash reporting, AI, card processors: absent from app packages.
- Custom JWT (`@fastify/jwt`), not a third-party IdP.

## Hosting

- Local Docker: API and nginx web.
- Production API and web host: not in the repo.
- Design site: GitHub Pages. Not the product apps.

## Transfers

A transfer outside the Dominican Republic is possible if Supabase, Google Fonts, or the production host sits abroad. That is not verified. Law No. 172-13 Article 80 needs attorney review after the region is known.

## Unknown

- Supabase region, DPA, backups.
- Production hosts.
- Log retention and who can read logs.
