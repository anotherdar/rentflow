import { afterEach, expect, it, vi } from 'vitest';
import { createRentflowClient } from '../client.js';
import { login } from './api.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('posts login without a bearer token', async () => {
  const calls: { url: string; init?: RequestInit }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      return new Response(
        JSON.stringify({ accessToken: 'next', user: { id: 'u1' } }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }),
  );
  const client = createRentflowClient({
    baseUrl: 'http://localhost:3001',
    getToken: () => 'stored',
    onUnauthorized: () => undefined,
  });
  await login(client, { email: 'a@b.c', password: 'secret' });
  expect(calls[0]?.url).toBe('http://localhost:3001/api/v1/auth/login');
  expect(calls[0]?.init?.method).toBe('POST');
  const headers = calls[0]?.init?.headers as Headers;
  expect(headers.get('Authorization')).toBeNull();
});
