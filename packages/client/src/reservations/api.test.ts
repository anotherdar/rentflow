import { afterEach, expect, it, vi } from 'vitest';
import { createRentflowClient } from '../client.js';
import { listReservations, setReservationStatus } from './api.js';

afterEach(() => {
  vi.unstubAllGlobals();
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
