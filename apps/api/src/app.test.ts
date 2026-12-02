import { databasePackage } from '@rentflow/database';
import { packageName } from '@rentflow/shared';
import { expect, it } from 'vitest';
import { buildApp } from './app.js';

it('responds to GET /health', async () => {
  const app = buildApp();
  const response = await app.inject({ method: 'GET', url: '/health' });

  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ status: 'ok' });

  await app.close();
});

it('resolves workspace packages', () => {
  expect(packageName).toBe('@rentflow/shared');
  expect(databasePackage).toBe('@rentflow/database');
});
