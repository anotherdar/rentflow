# Sharp and 1GB storage

Uploads are stored as-is today, up to 10MB each. Phone photos fill a 1GB bucket fast. Compress on the API before Storage writes.

## Scope

- Add `sharp` to `apps/api` only.
- One helper in `apps/api/src/modules/media/`. Detect the real type, resize, re-encode.
- Call it from `writeStoredImage` so vehicle photos and profile licenses shrink before they are stored.
- Keep the 10MB upload cap. Store only the compressed bytes.
- On vehicle delete, also remove the `vehicles` object. Today that file is left behind.
- On Expo, convert HEIC and resize license photos before upload.

Out of scope: extra image sizes, a CDN, rewriting files already in Storage.

## Targets

- Vehicles: WebP, long side 1280, quality about 75.
- Licenses: JPEG, long side 1600, quality about 80 so text stays readable. PDF licenses skip Sharp.
- Signatures: keep PNG or JPEG, shrink to the PDF box. `pdf-lib` cannot embed WebP.

## Memory

Sharp’s high RSS on Linux is fragmentation, not a true leak. The API image is `node:24-bookworm-slim`.

- Call `sharp.cache(false)` at boot.
- Process one image at a time. Sign must not decode the license and signature together.
- Set a tight `limitInputPixels`. The default allows about 268 million pixels.
- Keep `failOn` at `warning` for untrusted uploads.
- Before Node starts in Docker, set `MALLOC_ARENA_MAX=2`, or preload jemalloc.

## Input

- Call `.autoOrient()` before resize. Sharp strips EXIF by default, including orientation.
- Leave metadata stripped. Do not call `keepMetadata()`.
- Detect type from the file bytes. Do not trust `part.mimetype`.
- Prebuilt Sharp cannot decode iPhone HEIC. Reject HEIC on the API if it still arrives.

## Expo

License pickers live in profile and contract sign. Both use `expo-image-picker` with `quality: 0.85`. Expo 58 keeps iPhone HEIC as HEIC, and that quality setting does not convert it.

- Set `preferredAssetRepresentationMode` to `Compatible` on camera and library picks.
- Resize the license on the phone before upload: JPEG, long side 1600, quality about 80.
- Upload JPEG, PNG, or WebP only. Signatures stay PNG from the ink pad.

## Call sites

- `writeStoredImage` in `apps/api/src/modules/media/storage.ts`
- Vehicle create and update in `apps/api/src/modules/vehicles/routes.ts`
- Profile and admin document writes in `apps/api/src/modules/users/routes.ts`
- Vehicle delete in `apps/api/src/modules/vehicles/routes.ts` and `service.ts`
- Contract sign compresses the license and signature before they are stored. PDF licenses skip Sharp.
- License pick and resize in `apps/mobile/features/profile/use-profile-actions.ts` and `apps/mobile/features/contracts/use-contract-sign.ts`.
- Docker API env in `Dockerfile` and `docker-compose.yml`.

## Tests

- A large JPEG comes out smaller and under the size cap.
- Vehicle and document tests that expect the original bytes back must accept the compressed output.
- Deleting a vehicle removes its stored image.
- A sideways JPEG comes out upright, with no EXIF left.
- An image over the pixel cap is rejected.
- HEIC is rejected by the API.

## Docs after the change

Update `README.md`, `AGENTS.md`, and `docs/api-spec.md` if upload or image behavior changes. Mention Expo HEIC conversion and license resize in `AGENTS.md`. Update `ARCHITECTURE.md` only if the request path or buckets change.
