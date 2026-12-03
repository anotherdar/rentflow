import { afterEach, expect, it, vi } from 'vitest';
import { createRentflowClient } from '../client.js';
import { changePassword, deleteUser } from './api.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

function install(status: number) {
  let unauthorized = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      return new Response(
        JSON.stringify({
          error: { code: 'UNAUTHORIZED', message: 'no' },
        }),
        { status, headers: { 'content-type': 'application/json' } },
      );
    }),
  );
  const client = createRentflowClient({
    baseUrl: 'http://localhost:3001',
    getToken: () => 'token-1',
    onUnauthorized: () => {
      unauthorized += 1;
    },
  });
  return { client, unauthorized: () => unauthorized };
}

it('keeps the session when the current password is wrong', async () => {
  const harness = install(401);
  await expect(
    changePassword(harness.client, {
      currentPassword: 'old',
      newPassword: 'new-pass',
    }),
  ).rejects.toMatchObject({ status: 401 });
  expect(harness.unauthorized()).toBe(0);
});

it('clears the session when a user delete is unauthorized', async () => {
  const harness = install(401);
  await expect(deleteUser(harness.client, 'user-1')).rejects.toMatchObject({
    status: 401,
  });
  expect(harness.unauthorized()).toBe(1);
});
