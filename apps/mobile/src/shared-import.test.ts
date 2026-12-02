import { packageName } from '@rentflow/shared';
import { expect, it } from 'vitest';

it('imports the shared package', () => {
  expect(packageName).toBe('@rentflow/shared');
});
