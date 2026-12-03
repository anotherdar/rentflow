import { expect, it } from 'vitest';
import { AppError } from '../../errors.js';
import { maxStoredObjectBytes, memoryObjectStore } from './object-store.js';

it('stores a file at the 10MB limit', async () => {
  const store = memoryObjectStore();
  const body = new Uint8Array(maxStoredObjectBytes);
  await store.put('vehicles', 'car', body, 'image/png');
  const stored = await store.get('vehicles', 'car');
  expect(stored?.body.byteLength).toBe(maxStoredObjectBytes);
});

it('refuses a file over 10MB before it is stored', async () => {
  const store = memoryObjectStore();
  const body = new Uint8Array(maxStoredObjectBytes + 1);
  await expect(
    store.put('vehicles', 'car', body, 'image/png'),
  ).rejects.toBeInstanceOf(AppError);
  expect(await store.get('vehicles', 'car')).toBeNull();
});
