import { afterEach, expect, it, vi } from 'vitest';
import { createRentflowClient } from '../client.js';
import {
  createContract,
  fetchContractLicense,
  fetchContractPdf,
  getContract,
  listContracts,
} from './api.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('creates a contract with multipart license and signature', async () => {
  const calls: { url: string; init?: RequestInit }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      return new Response(
        JSON.stringify({
          id: 'c1',
          reservationId: 'r1',
          pdfUrl: '/api/v1/contracts/c1/pdf',
          signedAt: '2026-01-01T00:00:00.000Z',
        }),
        {
          status: 201,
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
  await createContract(client, {
    reservationId: 'r1',
    driverLicense: {
      uri: 'file://license.png',
      name: 'license.png',
      type: 'image/png',
    },
    signature: {
      uri: 'file://signature.png',
      name: 'signature.png',
      type: 'image/png',
    },
  });
  expect(calls[0]?.url).toBe('http://localhost:3001/api/v1/contracts');
  expect(calls[0]?.init?.method).toBe('POST');
  expect(calls[0]?.init?.body).toBeInstanceOf(FormData);
});

it('creates a contract without driverLicense when using profile license', async () => {
  const calls: { url: string; init?: RequestInit }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      return new Response(
        JSON.stringify({
          id: 'c2',
          reservationId: 'r2',
          pdfUrl: '/api/v1/contracts/c2/pdf',
          signedAt: '2026-01-01T00:00:00.000Z',
        }),
        {
          status: 201,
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
  await createContract(client, {
    reservationId: 'r2',
    signature: {
      uri: 'file://signature.png',
      name: 'signature.png',
      type: 'image/png',
    },
  });
  const body = calls[0]?.init?.body as FormData;
  expect(body.has('driverLicense')).toBe(false);
  expect(body.has('signature')).toBe(true);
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

it('reads a held contract license', async () => {
  const calls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      calls.push(String(input));
      return new Response(new Blob(['license']), { status: 200 });
    }),
  );
  const client = createRentflowClient({
    baseUrl: 'http://localhost:3001',
    getToken: () => 'token-1',
    onUnauthorized: () => undefined,
  });
  const license = await fetchContractLicense(client, 'c 1');
  expect(calls[0]).toBe('http://localhost:3001/api/v1/contracts/c%201/license');
  expect(license).toBeInstanceOf(Blob);
});
