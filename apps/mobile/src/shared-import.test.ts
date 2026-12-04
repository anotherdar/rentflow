import { useVehicles } from '@rentflow/client';
import { packageName, type PublicUser } from '@rentflow/shared';
import { expect, it } from 'vitest';

it('imports the shared package and a client hook', () => {
  const user = null as PublicUser | null;
  expect(packageName).toBe('@rentflow/shared');
  expect(user).toBeNull();
  expect(typeof useVehicles).toBe('function');
});
