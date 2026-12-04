import { afterEach, expect, it, vi } from 'vitest';
import { createRentflowClient } from '../client.js';
import {
  createReservation,
  listReservations,
  setReservationStatus,
} from './api.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('creates a reservation', async () => {
  const calls: { url: string; init?: RequestInit }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      return new Response(JSON.stringify({ id: 'r1', status: 'PENDING' }), {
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
  await createReservation(client, {
    vehicleId: 'v1',
    startDate: '2026-12-04',
    endDate: '2026-12-07',
  });
  expect(calls[0]?.url).toBe('http://localhost:3001/api/v1/reservations');
  expect(calls[0]?.init?.method).toBe('POST');
  expect(JSON.parse(String(calls[0]?.init?.body))).toEqual({
    vehicleId: 'v1',
    startDate: '2026-12-04',
    endDate: '2026-12-07',
  });
});

it('lists by status and patches the reservation status', async () => {
  const calls: { url: string; init?: RequestInit }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      return new Response(JSON.stringify({ id: 'r1', status: 'ACTIVE' }), {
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
  await listReservations(client, { status: 'PENDING', userId: 'user-1' });
  await setReservationStatus(client, 'r1', 'ACTIVE');
  expect(calls[0]?.url).toBe(
    'http://localhost:3001/api/v1/reservations?status=PENDING&userId=user-1',
  );
  expect(calls[1]?.url).toBe(
    'http://localhost:3001/api/v1/reservations/r1/status',
  );
  expect(calls[1]?.init?.method).toBe('PATCH');
  expect(JSON.parse(String(calls[1]?.init?.body))).toEqual({
    status: 'ACTIVE',
  });
});

it('requests a reservation page', async () => {
  const calls: string[] = [];
  const page = { items: [], page: 2, pageSize: 5, total: 3 };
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
  const result = await listReservations(client, { page: 2, pageSize: 5 });
  expect(calls[0]).toBe(
    'http://localhost:3001/api/v1/reservations?page=2&pageSize=5',
  );
  expect(result).toEqual(page);
});
