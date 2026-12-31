import { AppError } from '../../errors.js';
import type { ObjectStore } from './object-store.js';
import { compressLicenseImage, compressVehicleImage } from './compress.js';

export async function removeStoredImage(
  store: ObjectStore,
  bucket: string,
  id: string,
): Promise<void> {
  await store.remove(bucket, id);
}

export async function writeStoredImage(
  store: ObjectStore,
  bucket: string,
  id: string,
  buffer: Buffer,
): Promise<void> {
  const compressed =
    bucket === 'vehicles' || bucket === 'agencies'
      ? await compressVehicleImage(buffer)
      : await compressLicenseImage(buffer);
  if (compressed.mime === 'application/pdf') {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Image must be PNG, JPEG, or WEBP',
    );
  }
  await store.put(bucket, id, compressed.body, compressed.mime);
}

export async function findStoredImage(
  store: ObjectStore,
  bucket: string,
  id: string,
): Promise<{ body: Buffer; mime: string } | null> {
  return store.get(bucket, id);
}
