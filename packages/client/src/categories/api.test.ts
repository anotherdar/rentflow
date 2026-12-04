import { afterEach, expect, it, vi } from 'vitest';
import { createRentflowClient } from '../client.js';
import { listCategories, saveCategory } from './api.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('lists categories as an array or a page', async () => {
  const calls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      const body = url.includes('pageSize=')
        ? { items: [], page: 1, pageSize: 10, total: 0 }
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
  const listed = await listCategories(client);
  const page = await listCategories(client, { pageSize: 10 });
  expect(listed).toEqual([]);
  expect(calls[1]).toBe(
    'http://localhost:3001/api/v1/vehicle-categories?pageSize=10',
  );
  expect(page).toEqual({ items: [], page: 1, pageSize: 10, total: 0 });
});

it('patches an existing category and posts a new one', async () => {
  const calls: { url: string; init?: RequestInit }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      return new Response(JSON.stringify({ id: 'cat-1' }), {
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
  const body = {
    name: 'Sedan',
    description: 'Four doors',
    status: 'ACTIVE' as const,
  };
  await saveCategory(client, { id: 'cat-1', ...body });
  await saveCategory(client, { id: null, ...body });
  expect(calls[0]?.url).toBe(
    'http://localhost:3001/api/v1/vehicle-categories/cat-1',
  );
  expect(calls[0]?.init?.method).toBe('PATCH');
  expect(calls[1]?.url).toBe('http://localhost:3001/api/v1/vehicle-categories');
  expect(calls[1]?.init?.method).toBe('POST');
});
