import { afterEach, expect, it, vi } from 'vitest';
import { createRentflowClient } from '../client.js';
import {
  changePassword,
  deleteUser,
  listUsers,
  uploadMyDocument,
} from './api.js';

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

it('uploads the current user document', async () => {
  const calls: { url: string; init?: RequestInit }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      return new Response(
        JSON.stringify({
          id: 'u1',
          fullName: 'Alex',
          email: 'alex@rentflow.local',
          role: 'CLIENT',
          phone: null,
          documentUrl: '/api/v1/users/u1/document',
          createdAt: '2026-01-01T00:00:00.000Z',
        }),
        {
          status: 200,
          headers: { 'content-type': 'application/json' },
        },
      );
    }),
  );
  const client = createRentflowClient({
    baseUrl: 'http://localhost:3001',
    getToken: () => 'token-1',
    onUnauthorized: () => undefined,
  });
  await uploadMyDocument(client, {
    uri: 'file://license.png',
    name: 'license.png',
    type: 'image/png',
  });
  expect(calls[0]?.url).toBe('http://localhost:3001/api/v1/users/me/document');
  expect(calls[0]?.init?.method).toBe('POST');
  expect(calls[0]?.init?.body).toBeInstanceOf(FormData);
});

it('lists users as an array or a page', async () => {
  const calls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      const body = url.includes('page=')
        ? { items: [], page: 1, pageSize: 20, total: 0 }
        : [];
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }),
  );
  const client = createRentflowClient({
    baseUrl: 'http://localhost:3001',
    getToken: () => 'token-1',
    onUnauthorized: () => undefined,
  });
  const listed = await listUsers(client);
  const page = await listUsers(client, { page: 1 });
  expect(listed).toEqual([]);
  expect(calls[1]).toBe('http://localhost:3001/api/v1/users?page=1');
  expect(page).toEqual({ items: [], page: 1, pageSize: 20, total: 0 });
});

it('clears the session when a user delete is unauthorized', async () => {
  const harness = install(401);
  await expect(deleteUser(harness.client, 'user-1')).rejects.toMatchObject({
    status: 401,
  });
  expect(harness.unauthorized()).toBe(1);
});
