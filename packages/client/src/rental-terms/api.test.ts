import { afterEach, expect, it, vi } from 'vitest';
import { createRentflowClient } from '../client.js';
import { getRentalTerms, updateRentalTerms } from './api.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('reads and updates rental terms', async () => {
  const calls: { url: string; method?: string }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), method: init?.method });
      return new Response(
        JSON.stringify({
          body: 'Terms for {{dates}}',
          updatedAt: '2026-01-01T00:00:00.000Z',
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

  await getRentalTerms(client);
  expect(calls[0]).toEqual({
    url: 'http://localhost:3001/api/v1/rental-terms',
    method: 'GET',
  });

  await updateRentalTerms(client, { body: 'Updated terms' });
  expect(calls[1]).toEqual({
    url: 'http://localhost:3001/api/v1/rental-terms',
    method: 'PATCH',
  });
});
