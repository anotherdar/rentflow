import { databasePackage } from '@rentflow/database';
import { packageName } from '@rentflow/shared';
import { expect, it } from 'vitest';
import { createTestContext } from './test/helpers.js';

it('responds to GET /health', async () => {
  const { app } = await createTestContext();
  const response = await app.inject({ method: 'GET', url: '/health' });

  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ status: 'ok' });

  await app.close();
});

it('serves the OpenAPI document', async () => {
  const { app } = await createTestContext({ swagger: true });
  const response = await app.inject({ method: 'GET', url: '/docs/json' });

  expect(response.statusCode).toBe(200);
  expect(response.json().info.title).toBe('RentFlow API');
  expect(response.json().paths['/api/v1/auth/login']).toBeDefined();
  expect(response.json().paths['/api/v1/vehicles']).toBeDefined();

  await app.close();
});

it('resolves workspace packages', () => {
  expect(packageName).toBe('@rentflow/shared');
  expect(databasePackage).toBe('@rentflow/database');
});
