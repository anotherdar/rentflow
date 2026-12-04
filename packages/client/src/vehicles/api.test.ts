import { afterEach, expect, it, vi } from 'vitest';
import { createRentflowClient } from '../client.js';
import { createVehicle, listVehicleCatalog, listVehicles } from './api.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

const vehicle = {
  licensePlate: 'A1',
  brand: 'Toyota',
  model: 'Yaris',
  year: 2024,
  dailyRate: 5000,
  currency: 'DOP' as const,
  status: 'AVAILABLE' as const,
  categoryId: 'cat-1',
};

it('filters vehicles and posts JSON when there is no photo', async () => {
  const calls: { url: string; init?: RequestInit }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      return new Response(JSON.stringify([]), {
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
  const listed = await listVehicles(client, { status: 'AVAILABLE' });
  expect(listed).toEqual([]);
  await createVehicle(client, { ...vehicle, imageUrl: null });
  expect(calls[0]?.url).toBe(
    'http://localhost:3001/api/v1/vehicles?status=AVAILABLE',
  );
  expect(calls[1]?.init?.method).toBe('POST');
  const headers = calls[1]?.init?.headers as Headers;
  expect(headers.get('Content-Type')).toBe('application/json');
  expect(JSON.parse(String(calls[1]?.init?.body))).toMatchObject({
    imageUrl: null,
    dailyRate: 5000,
  });
});

it('requests a vehicle page', async () => {
  const calls: string[] = [];
  const page = { items: [], page: 2, pageSize: 5, total: 0 };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      calls.push(String(input));
      return new Response(JSON.stringify(page), {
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
  const result = await listVehicles(client, {
    status: 'AVAILABLE',
    page: 2,
    pageSize: 5,
  });
  expect(calls[0]).toBe(
    'http://localhost:3001/api/v1/vehicles?status=AVAILABLE&page=2&pageSize=5',
  );
  expect(result).toEqual(page);
});

it('requests a catalog page with search, category, and page', async () => {
  const calls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      calls.push(String(input));
      return new Response(
        JSON.stringify({ items: [], page: 2, pageSize: 12, total: 0 }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }),
  );
  const client = createRentflowClient({
    baseUrl: 'http://localhost:3001',
    getToken: () => null,
    onUnauthorized: () => undefined,
  });
  await listVehicleCatalog(client, {
    q: 'yaris',
    categoryId: 'cat-1',
    page: 2,
    pageSize: 12,
  });
  expect(calls[0]).toBe(
    'http://localhost:3001/api/v1/vehicles/catalog?q=yaris&categoryId=cat-1&page=2&pageSize=12',
  );
});

it('sends a photo as form data without forcing the content type', async () => {
  const calls: { url: string; init?: RequestInit }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      return new Response(JSON.stringify({ id: 'v1' }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      });
    }),
  );
  const client = createRentflowClient({
    baseUrl: 'http://localhost:3001',
    getToken: () => 'token-1',
    onUnauthorized: () => undefined,
  });
  const image = new File(['photo'], 'studio.png', { type: 'image/png' });
  await createVehicle(client, vehicle, image);
  const headers = calls[0]?.init?.headers as Headers;
  expect(headers.get('Content-Type')).toBeNull();
  expect(calls[0]?.init?.body).toBeInstanceOf(FormData);
  const form = calls[0]?.init?.body as FormData;
  expect(form.get('image')).toBeInstanceOf(File);
  expect(form.get('year')).toBe('2024');
});
