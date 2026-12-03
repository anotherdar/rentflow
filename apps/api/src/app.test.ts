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

it('allows only configured origins and rate limits auth attempts', async () => {
  const { app } = await createTestContext({
    corsOrigin: 'http://localhost:5173',
    rateLimitMax: 20,
    authRateLimitMax: 1,
    rateLimitWindowMs: 60_000,
  });

  const allowed = await app.inject({
    method: 'GET',
    url: '/health',
    headers: { origin: 'http://localhost:5173' },
  });
  const blocked = await app.inject({
    method: 'GET',
    url: '/health',
    headers: { origin: 'https://evil.example' },
  });
  const firstLogin = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: 'a@b.co', password: 'wrong-password' },
  });
  const secondLogin = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: 'a@b.co', password: 'wrong-password' },
  });

  expect(allowed.statusCode).toBe(200);
  expect(allowed.headers['access-control-allow-origin']).toBe(
    'http://localhost:5173',
  );
  expect(allowed.headers['x-content-type-options']).toBe('nosniff');
  expect(allowed.headers['x-frame-options']).toBe('DENY');
  expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  expect(firstLogin.statusCode).not.toBe(429);
  expect(secondLogin.statusCode).toBe(429);
  expect(secondLogin.json()).toEqual({
    error: { code: 'RATE_LIMITED', message: 'Too many requests' },
  });

  await app.close();
});

it('resolves workspace packages', () => {
  expect(packageName).toBe('@rentflow/shared');
  expect(databasePackage).toBe('@rentflow/database');
});
