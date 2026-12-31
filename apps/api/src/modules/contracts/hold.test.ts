import { eq } from 'drizzle-orm';
import { users } from '@rentflow/database';
import { beforeEach, expect, it } from 'vitest';
import {
  bearer,
  insertCategory,
  insertUser,
  login,
  multipart,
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

async function createVehicle(): Promise<string> {
  const vehicle = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: {
      licensePlate: `H${Math.random().toString(36).slice(2, 8)}`,
      brand: 'Honda',
      model: 'Civic',
      year: 2023,
      dailyRate: 5200,
      currency: 'DOP',
      categoryId,
    },
  });
  expect(vehicle.statusCode).toBe(201);
  return vehicle.json().id as string;
}

async function signRental(
  vehicleId: string,
  startDate: string,
  endDate: string,
): Promise<{ reservationId: string; contractId: string }> {
  const reservation = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: { vehicleId, startDate, endDate },
  });
  expect(reservation.statusCode).toBe(201);
  const reservationId = reservation.json().id as string;
  const approved = await app.inject({
    method: 'POST',
    url: `/api/v1/reservations/${reservationId}/approve`,
    headers: bearer(adminToken),
  });
  expect(approved.statusCode).toBe(200);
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
  return { reservationId, contractId: signed.json().id as string };
}

async function setVehicleStatus(vehicleId: string, status: string) {
  const updated = await app.inject({
    method: 'PATCH',
    url: `/api/v1/vehicles/${vehicleId}`,
    headers: bearer(adminToken),
    payload: { status },
  });
  expect(updated.statusCode).toBe(200);
}

async function licenseStatus(contractId: string, token = clientToken) {
  const response = await app.inject({
    method: 'GET',
    url: `/api/v1/contracts/${contractId}/license`,
    headers: bearer(token),
  });
  return response.statusCode;
}

async function completeRental(reservationId: string) {
  const active = await app.inject({
    method: 'PATCH',
    url: `/api/v1/reservations/${reservationId}/status`,
    headers: bearer(adminToken),
    payload: { status: 'ACTIVE' },
  });
  expect(active.statusCode).toBe(200);
  const completed = await app.inject({
    method: 'PATCH',
    url: `/api/v1/reservations/${reservationId}/status`,
    headers: bearer(adminToken),
    payload: { status: 'COMPLETED' },
  });
  expect(completed.statusCode).toBe(200);
}

it('serves the held license to the owner or admin and hides it from others', async () => {
  const vehicleId = await createVehicle();
  const { contractId } = await signRental(
    vehicleId,
    '2030-10-01',
    '2030-10-03',
  );

  expect(await licenseStatus(contractId)).toBe(200);
  expect(await licenseStatus(contractId, adminToken)).toBe(200);
  expect(await licenseStatus(contractId, otherToken)).toBe(404);
});

it('keeps the license after completion and deletes it when inspection moves to cleaning', async () => {
  const vehicleId = await createVehicle();
  const { reservationId, contractId } = await signRental(
    vehicleId,
    '2030-10-01',
    '2030-10-03',
  );
  await completeRental(reservationId);
  expect(await licenseStatus(contractId)).toBe(200);

  await setVehicleStatus(vehicleId, 'CLEANING');
  expect(await licenseStatus(contractId)).toBe(404);

  const me = await app.inject({
    method: 'GET',
    url: '/api/v1/users/me',
    headers: bearer(clientToken),
  });
  expect(me.json().documentUrl).toBeNull();
});

it('keeps the license through maintenance until the vehicle is available', async () => {
  const vehicleId = await createVehicle();
  const { reservationId, contractId } = await signRental(
    vehicleId,
    '2030-11-01',
    '2030-11-03',
  );
  await completeRental(reservationId);
  await setVehicleStatus(vehicleId, 'MAINTENANCE');
  expect(await licenseStatus(contractId)).toBe(200);

  await setVehicleStatus(vehicleId, 'CLEANING');
  expect(await licenseStatus(contractId)).toBe(200);

  await setVehicleStatus(vehicleId, 'AVAILABLE');
  expect(await licenseStatus(contractId)).toBe(404);
});

it('deletes a leftover hold when inspection skips to available', async () => {
  const vehicleId = await createVehicle();
  const { reservationId, contractId } = await signRental(
    vehicleId,
    '2030-12-01',
    '2030-12-03',
  );
  await completeRental(reservationId);
  await setVehicleStatus(vehicleId, 'AVAILABLE');
  expect(await licenseStatus(contractId)).toBe(404);
});

it('deletes the hold when a signed rental is cancelled before it is active', async () => {
  const vehicleId = await createVehicle();
  const { reservationId, contractId } = await signRental(
    vehicleId,
    '2031-01-01',
    '2031-01-03',
  );
  const cancelled = await app.inject({
    method: 'PATCH',
    url: `/api/v1/reservations/${reservationId}/status`,
    headers: bearer(adminToken),
    payload: { status: 'CANCELLED' },
  });
  expect(cancelled.statusCode).toBe(200);
  expect(await licenseStatus(contractId)).toBe(404);
});

it('keeps the profile license when another rental is still open', async () => {
  const firstVehicle = await createVehicle();
  const first = await signRental(firstVehicle, '2031-02-01', '2031-02-03');
  const secondVehicle = await createVehicle();
  const pending = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: {
      vehicleId: secondVehicle,
      startDate: '2031-03-01',
      endDate: '2031-03-03',
    },
  });
  expect(pending.statusCode).toBe(201);

  await completeRental(first.reservationId);
  await setVehicleStatus(firstVehicle, 'CLEANING');
  expect(await licenseStatus(first.contractId)).toBe(404);

  const me = await app.inject({
    method: 'GET',
    url: '/api/v1/users/me',
    headers: bearer(clientToken),
  });
  expect(me.json().documentUrl).toBe(`/api/v1/users/${me.json().id}/document`);
});

it('blocks account close while a rental is open or a license is held', async () => {
  const vehicleId = await createVehicle();
  await signRental(vehicleId, '2031-04-01', '2031-04-03');

  const blocked = await app.inject({
    method: 'DELETE',
    url: '/api/v1/users/me',
    headers: bearer(clientToken),
  });
  expect(blocked.statusCode).toBe(409);
  expect(blocked.json().error.code).toBe('ACCOUNT_IN_USE');
});

it('anonymizes the client after the rental and hold are gone', async () => {
  const vehicleId = await createVehicle();
  const { reservationId, contractId } = await signRental(
    vehicleId,
    '2031-05-01',
    '2031-05-03',
  );
  await completeRental(reservationId);
  await setVehicleStatus(vehicleId, 'CLEANING');
  expect(await licenseStatus(contractId)).toBe(404);

  const closed = await app.inject({
    method: 'DELETE',
    url: '/api/v1/users/me',
    headers: bearer(clientToken),
  });
  expect(closed.statusCode).toBe(204);

  const [stored] = await app.db
    .select()
    .from(users)
    .where(eq(users.email, 'client@rentflow.local'));
  expect(stored).toBeUndefined();

  const loginOld = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: 'client@rentflow.local', password: 'password123' },
  });
  expect(loginOld.statusCode).toBe(401);

  const pdf = await app.inject({
    method: 'GET',
    url: `/api/v1/contracts/${contractId}/pdf`,
    headers: bearer(adminToken),
  });
  expect(pdf.statusCode).toBe(200);
});
