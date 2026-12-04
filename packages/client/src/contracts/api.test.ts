import { afterEach, expect, it, vi } from 'vitest';
import { createRentflowClient } from '../client.js';
import { fetchContractPdf, getContract, listContracts } from './api.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('lists contracts as an array or a page', async () => {
  const calls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      const body = url.includes('page=')
        ? { items: [], page: 3, pageSize: 20, total: 4 }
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
  const listed = await listContracts(client);
  const page = await listContracts(client, { page: 3 });
  expect(listed).toEqual([]);
  expect(calls[1]).toBe('http://localhost:3001/api/v1/contracts?page=3');
  expect(page).toEqual({ items: [], page: 3, pageSize: 20, total: 4 });
});

it('reads a contract and its pdf', async () => {
  const calls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      if (url.endsWith('/pdf')) {
        return new Response(new Blob(['%PDF']), { status: 200 });
      }
      return new Response(JSON.stringify({ id: 'c1' }), {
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
  await getContract(client, 'c1');
  const pdf = await fetchContractPdf(client, 'c 1');
  expect(calls[0]).toBe('http://localhost:3001/api/v1/contracts/c1');
  expect(calls[1]).toBe('http://localhost:3001/api/v1/contracts/c%201/pdf');
  expect(pdf).toBeInstanceOf(Blob);
});
