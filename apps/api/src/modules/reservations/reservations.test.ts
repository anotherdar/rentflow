import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { reservations, users } from '@rentflow/database';
import { beforeEach, expect, it } from 'vitest';
import {
  bearer,
  insertCategory,
  insertUser,
  login,
  multipart,
  testAgencyId,
  tinyPng,
  useTestApp,
} from '../../test/helpers.js';
import type { AppInstance } from '../../types.js';

const context = useTestApp();
let app: AppInstance;
let adminToken: string;
let clientToken: string;
let otherToken: string;
let categoryId: string;

async function createVehicle(
  status = 'AVAILABLE',
  dailyRate = 4500,
  currency = 'USD',
): Promise<string> {
  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: {
      licensePlate: `P${Math.random().toString(36).slice(2, 8)}`,
      brand: 'Toyota',
      model: 'Corolla',
      year: 2024,
      dailyRate,
      status,
      categoryId,
      currency,
    },
  });
  expect(response.statusCode).toBe(201);
  return response.json().id as string;
}

beforeEach(async () => {
  app = (await context.current()).app;
  await insertUser(app, {
    email: 'admin@rentflow.local',
    password: 'password123',
    role: 'AGENCY',
  });
  await insertUser(app, {
    email: 'client@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  await insertUser(app, {
    email: 'other@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  adminToken = await login(app, 'admin@rentflow.local', 'password123');
  clientToken = await login(app, 'client@rentflow.local', 'password123');
  otherToken = await login(app, 'other@rentflow.local', 'password123');
  categoryId = await insertCategory(app);
});

it('copies the vehicle currency onto the reservation', async () => {
  const vehicleId = await createVehicle('AVAILABLE', 4500, 'DOP');
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: {
      vehicleId,
      startDate: '2030-06-01',
      endDate: '2030-06-03',
    },
  });
  expect(created.statusCode).toBe(201);
  expect(created.json().currency).toBe('DOP');

  const changed = await app.inject({
    method: 'PATCH',
    url: `/api/v1/vehicles/${vehicleId}`,
    headers: bearer(adminToken),
    payload: { currency: 'USD' },
  });
  expect(changed.statusCode).toBe(200);

  const stored = await app.inject({
    method: 'GET',
    url: `/api/v1/reservations/${created.json().id}`,
    headers: bearer(clientToken),
  });
  expect(stored.json().currency).toBe('DOP');
});

it('validates dates, blocks unavailable vehicles, and calculates cost on the server', async () => {
  const vehicleId = await createVehicle();
  const maintenanceId = await createVehicle('MAINTENANCE', 8000);

  const invalid = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: { vehicleId, startDate: '2030-02-31', endDate: '2030-03-02' },
  });
  expect(invalid.statusCode).toBe(400);

  const past = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: { vehicleId, startDate: '2020-01-01', endDate: '2020-01-03' },
  });
  expect(past.statusCode).toBe(400);

  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: {
      vehicleId,
      startDate: '2030-06-01',
      endDate: '2030-06-03',
      totalCost: 1,
    },
  });
  expect(created.statusCode).toBe(201);
  expect(created.json().totalCost).toBe(9000);
  expect(created.json().status).toBe('PENDING');
  expect(created.json().vehicle).toMatchObject({
    brand: 'Toyota',
    model: 'Corolla',
    dailyRate: 4500,
  });

  const unavailable = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: {
      vehicleId: maintenanceId,
      startDate: '2030-07-01',
      endDate: '2030-07-03',
    },
  });
  expect(unavailable.statusCode).toBe(409);
  expect(unavailable.json().error.code).toBe('VEHICLE_UNAVAILABLE');
});

it('prevents overlapping reservations and lets admins approve or reject them', async () => {
  const vehicleId = await createVehicle();
  const payload = { vehicleId, startDate: '2030-08-01', endDate: '2030-08-04' };

  const first = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload,
  });
  expect(first.statusCode).toBe(201);
  const reservationId = first.json().id as string;

  const overlap = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(otherToken),
    payload: { vehicleId, startDate: '2030-08-03', endDate: '2030-08-06' },
  });
  expect(overlap.statusCode).toBe(409);
  expect(overlap.json().error.code).toBe('RESERVATION_OVERLAP');

  const clientApprove = await app.inject({
    method: 'POST',
    url: `/api/v1/reservations/${reservationId}/approve`,
    headers: bearer(clientToken),
  });
  expect(clientApprove.statusCode).toBe(403);

  const hidden = await app.inject({
    method: 'GET',
    url: `/api/v1/reservations/${reservationId}`,
    headers: bearer(otherToken),
  });
  expect(hidden.statusCode).toBe(404);

  const approved = await app.inject({
    method: 'POST',
    url: `/api/v1/reservations/${reservationId}/approve`,
    headers: bearer(adminToken),
  });
  expect(approved.statusCode).toBe(200);
  expect(approved.json().status).toBe('APPROVED');

  const rejectedAgain = await app.inject({
    method: 'POST',
    url: `/api/v1/reservations/${reservationId}/reject`,
    headers: bearer(adminToken),
  });
  expect(rejectedAgain.statusCode).toBe(409);

  const second = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(otherToken),
    payload: { vehicleId, startDate: '2030-09-01', endDate: '2030-09-02' },
  });
  const rejected = await app.inject({
    method: 'POST',
    url: `/api/v1/reservations/${second.json().id}/reject`,
    headers: bearer(adminToken),
  });
  expect(rejected.statusCode).toBe(200);
  expect(rejected.json().status).toBe('CANCELLED');

  const rebooked = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: { vehicleId, startDate: '2030-09-01', endDate: '2030-09-02' },
  });
  expect(rebooked.statusCode).toBe(201);
});

it('requires a signed contract before marking a reservation active', async () => {
  const vehicleId = await createVehicle();
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: {
      vehicleId,
      startDate: '2030-10-01',
      endDate: '2030-10-03',
    },
  });
  expect(created.statusCode).toBe(201);
  const reservationId = created.json().id as string;

  const approved = await app.inject({
    method: 'POST',
    url: `/api/v1/reservations/${reservationId}/approve`,
    headers: bearer(adminToken),
  });
  expect(approved.statusCode).toBe(200);

  const blocked = await app.inject({
    method: 'PATCH',
    url: `/api/v1/reservations/${reservationId}/status`,
    headers: bearer(adminToken),
    payload: { status: 'ACTIVE' },
  });
  expect(blocked.statusCode).toBe(409);
  expect(blocked.json().error.code).toBe('CONTRACT_REQUIRED');

  const form = multipart([
    { name: 'reservationId', value: reservationId },
    {
      name: 'driverLicense',
      value: tinyPng,
      filename: 'license.png',
      mime: 'image/png',
    },
    {
      name: 'signature',
      value: tinyPng,
      filename: 'signature.png',
      mime: 'image/png',
    },
  ]);
  const signed = await app.inject({
    method: 'POST',
    url: '/api/v1/contracts',
    headers: { ...bearer(clientToken), ...form.headers },
    payload: form.payload,
  });
  expect(signed.statusCode).toBe(201);

  const activated = await app.inject({
    method: 'PATCH',
    url: `/api/v1/reservations/${reservationId}/status`,
    headers: bearer(adminToken),
    payload: { status: 'ACTIVE' },
  });
  expect(activated.statusCode).toBe(200);
  expect(activated.json().status).toBe('ACTIVE');
});

async function signContract(reservationId: string) {
  const form = multipart([
    { name: 'reservationId', value: reservationId },
    {
      name: 'driverLicense',
      value: tinyPng,
      filename: 'license.png',
      mime: 'image/png',
    },
    {
      name: 'signature',
      value: tinyPng,
      filename: 'signature.png',
      mime: 'image/png',
    },
  ]);
  const signed = await app.inject({
    method: 'POST',
    url: '/api/v1/contracts',
    headers: { ...bearer(clientToken), ...form.headers },
    payload: form.payload,
  });
  expect(signed.statusCode).toBe(201);
}

it('sets the vehicle to INSPECTION when an active rental is completed', async () => {
  const vehicleId = await createVehicle();
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: {
      vehicleId,
      startDate: '2030-10-10',
      endDate: '2030-10-12',
    },
  });
  const reservationId = created.json().id as string;
  await app.inject({
    method: 'POST',
    url: `/api/v1/reservations/${reservationId}/approve`,
    headers: bearer(adminToken),
  });
  await signContract(reservationId);
  await app.inject({
    method: 'PATCH',
    url: `/api/v1/reservations/${reservationId}/status`,
    headers: bearer(adminToken),
    payload: { status: 'ACTIVE' },
  });

  const completed = await app.inject({
    method: 'PATCH',
    url: `/api/v1/reservations/${reservationId}/status`,
    headers: bearer(adminToken),
    payload: { status: 'COMPLETED' },
  });
  expect(completed.statusCode).toBe(200);

  const vehicle = await app.inject({
    method: 'GET',
    url: `/api/v1/vehicles/${vehicleId}`,
    headers: bearer(adminToken),
  });
  expect(vehicle.json().status).toBe('INSPECTION');
});

it('returns the vehicle to AVAILABLE when a signed rental is cancelled before active', async () => {
  const vehicleId = await createVehicle();
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: {
      vehicleId,
      startDate: '2030-10-20',
      endDate: '2030-10-22',
    },
  });
  const reservationId = created.json().id as string;
  await app.inject({
    method: 'POST',
    url: `/api/v1/reservations/${reservationId}/approve`,
    headers: bearer(adminToken),
  });
  await signContract(reservationId);

  const cancelled = await app.inject({
    method: 'PATCH',
    url: `/api/v1/reservations/${reservationId}/status`,
    headers: bearer(adminToken),
    payload: { status: 'CANCELLED' },
  });
  expect(cancelled.statusCode).toBe(200);

  const vehicle = await app.inject({
    method: 'GET',
    url: `/api/v1/vehicles/${vehicleId}`,
    headers: bearer(adminToken),
  });
  expect(vehicle.json().status).toBe('AVAILABLE');
});

it('pages reservations and keeps the status and owner filters', async () => {
  const [client] = await app.db
    .select()
    .from(users)
    .where(eq(users.email, 'client@rentflow.local'));
  const [other] = await app.db
    .select()
    .from(users)
    .where(eq(users.email, 'other@rentflow.local'));
  if (!client || !other) throw new Error('users missing');
  const vehicleId = await createVehicle();
  const agencyId = await testAgencyId(app);
  await app.db.insert(reservations).values([
    {
      id: randomUUID(),
      agencyId,
      userId: client.id,
      vehicleId,
      startDate: '2031-01-01',
      endDate: '2031-01-03',
      totalCost: 9000,
      currency: 'USD',
      status: 'PENDING',
      createdAt: '2031-01-01T00:00:00.000Z',
    },
    {
      id: randomUUID(),
      agencyId,
      userId: client.id,
      vehicleId,
      startDate: '2031-02-01',
      endDate: '2031-02-03',
      totalCost: 9000,
      currency: 'USD',
      status: 'PENDING',
      createdAt: '2031-02-01T00:00:00.000Z',
    },
    {
      id: randomUUID(),
      agencyId,
      userId: other.id,
      vehicleId,
      startDate: '2031-03-01',
      endDate: '2031-03-03',
      totalCost: 9000,
      currency: 'USD',
      status: 'CANCELLED',
      createdAt: '2031-03-01T00:00:00.000Z',
    },
  ]);

  const all = await app.inject({
    method: 'GET',
    url: '/api/v1/reservations',
    headers: bearer(adminToken),
  });
  expect(all.statusCode).toBe(200);
  expect(all.json()).toHaveLength(3);

  const pending = await app.inject({
    method: 'GET',
    url: '/api/v1/reservations?status=PENDING',
    headers: bearer(adminToken),
  });
  expect(pending.json()).toHaveLength(2);

  const first = await app.inject({
    method: 'GET',
    url: '/api/v1/reservations?status=PENDING&pageSize=1',
    headers: bearer(adminToken),
  });
  expect(first.statusCode).toBe(200);
  expect(first.json()).toMatchObject({ page: 1, pageSize: 1, total: 2 });
  expect(first.json().items[0].status).toBe('PENDING');

  const past = await app.inject({
    method: 'GET',
    url: '/api/v1/reservations?page=9&pageSize=1',
    headers: bearer(adminToken),
  });
  expect(past.json()).toEqual({ items: [], page: 9, pageSize: 1, total: 3 });

  const own = await app.inject({
    method: 'GET',
    url: '/api/v1/reservations?page=1',
    headers: bearer(clientToken),
  });
  expect(own.json()).toMatchObject({ page: 1, pageSize: 20, total: 2 });
  expect(own.json().items).toHaveLength(2);

  const rejected = await app.inject({
    method: 'GET',
    url: '/api/v1/reservations?pageSize=101',
    headers: bearer(adminToken),
  });
  expect(rejected.statusCode).toBe(400);
  expect(rejected.json().error.code).toBe('VALIDATION_ERROR');
});
