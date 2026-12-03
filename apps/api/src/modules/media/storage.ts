import { AppError } from '../../errors.js';
import type { ObjectStore } from './object-store.js';

const extensions: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
};

export function extensionForImage(mime: string): string {
  const extension = extensions[mime];
  if (!extension) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Image must be PNG, JPEG, or WEBP',
    );
  }
  return extension;
}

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
  mime: string,
): Promise<void> {
  extensionForImage(mime);
  await store.put(bucket, id, buffer, mime);
}

export async function findStoredImage(
  store: ObjectStore,
  bucket: string,
  id: string,
): Promise<{ body: Buffer; mime: string } | null> {
  return store.get(bucket, id);
}
