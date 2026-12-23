# Data protection

This is a product plan, not legal advice. Dominican Republic still runs on Ley 172-13. The app collects identity data and today keeps more copies than the rental needs.

## Assumptions

- The PDF keeps the signature only. The license is not added to the PDF.
- The hold copy is the file in the `licenses` bucket, keyed by contract id. It is not stored in Postgres.
- `INSPECTION` → `CLEANING`: delete that contract license.
- `INSPECTION` → `MAINTENANCE`: keep it. Delete it when the vehicle later becomes `AVAILABLE`.
- Completing a rental does not delete the license. Cancel before `ACTIVE` deletes it when the vehicle returns to `AVAILABLE`.
- Signature copies in the database and the `signatures` bucket go away once the PDF is saved. The PDF is the signature record.
- The profile `documents` file is only for reuse on the next sign. Delete it when that user has no `PENDING`, `APPROVED`, or `ACTIVE` rental and no held contract license.
- The next rental needs a new upload after the profile file is gone.

## Stop storing documents in the database

- Stop writing `driverLicenseBase64` and `signatureBase64`.
- Drop those columns from `contracts`. Existing license files already live in the `licenses` bucket, so the migration does not copy base64 back to Storage.
- `GET /contracts/:id` returns the summary fields only.
- Admin preview reads the held file from Storage. The signature is on the PDF.

## What sign does

On `POST /contracts`:

1. Save the PDF with the signature. The PDF today already has the signature only.
2. Keep the license in `licenses` for that contract. Keep the profile `documents` file while reuse or a hold still needs it.
3. Do not keep the signature file after the PDF is written.
4. Do not write license or signature base64 to Postgres.

## Delete the license

Run this on vehicle status change. The API already writes that status. No scheduler.

- Previous `INSPECTION`, next `CLEANING`: delete the held license for that vehicle’s last signed contract.
- Next `AVAILABLE`: delete any held license still left for that vehicle. This covers the maintenance path, a skip from `INSPECTION` to `AVAILABLE`, and cancel before `ACTIVE`.
- Next `CLEANING` after `MAINTENANCE`: keep the license until `AVAILABLE`.

After a contract license is deleted, delete the profile `documents` file and clear `documentUrl` only if that user has no open rental and no other held license.

`signatures` can stay unused after sign. Removing the bucket is optional.

## Held license read

Add `GET /contracts/:id/license`. Same auth as the contract PDF: owner or `ADMIN`. Stream the `licenses` object. `404` after it is deleted. Reuse the document blob pattern already used for `GET /users/:id/document`.

## Ley 172-13 minimum

- A real privacy notice: what is collected, why, Supabase as host abroad, how to access, correct, and delete. Say that the license is kept until cleaning on the happy path, and until the vehicle is available again after maintenance.
- Register checkbox that must be checked. Store `privacyAcceptedAt` on the user.
- Wire the Privacy row in mobile Settings to that notice. It does nothing today.
- Client account close: reservations restrict a hard user delete. Anonymize name, email, and phone, replace the password hash, and delete leftover profile files. Keep the signed PDF and reservation history. Block close while a rental is open or a license is still held.

Out of scope: a full ARCO portal, a breach desk, extra consent screens, a cron that deletes licenses after N days.

## Call sites

- Schema and migration in `packages/database`
- Contract types in `@rentflow/shared` and `@rentflow/client`
- `apps/api/src/modules/contracts/service.ts`, `storage.ts`, `routes.ts`
- Vehicle status change in `apps/api/src/modules/vehicles/service.ts`
- Web previews in `apps/web/src/features/contracts` and `apps/web/src/features/clients`
- Mobile sign flow for profile license reuse
- Register and Settings on mobile, and register on web if clients can sign up there
- Account close on the API and a client path in the app

## Tests

- Sign stores a PDF and does not persist license or signature base64.
- After sign, the signature file is gone and the license file is still held.
- `COMPLETED` keeps the license. `INSPECTION` → `CLEANING` deletes it. `INSPECTION` → `MAINTENANCE` keeps it until `AVAILABLE`.
- `INSPECTION` → `AVAILABLE` also deletes a leftover hold.
- A second open rental keeps the profile license when the first hold ends.
- `GET /contracts/:id/license` returns the file while held and `404` after delete.
- Register fails without the privacy checkbox.
- Account close is blocked while a rental is open or a license is still held. After that it anonymizes the user.

## Docs after the change

Update `README.md`, `AGENTS.md`, and `docs/api-spec.md` for contract fields, license hold and delete, privacy, and account close. Update `ARCHITECTURE.md` for schema and the contract file flow.
