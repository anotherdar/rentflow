import { expect, it } from 'vitest';
import { healthStatus, packageName } from './index.js';

it('exports the shared package identity and health contract', () => {
  expect(packageName).toBe('@rentflow/shared');
  expect(healthStatus).toEqual({ status: 'ok' });
});
