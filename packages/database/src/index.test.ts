import { expect, it } from 'vitest';
import { databasePackage } from './index.js';

it('identifies the database package', () => {
  expect(databasePackage).toBe('@rentflow/database');
});
