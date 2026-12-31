import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { contracts, reservations, users } from '@rentflow/database';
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

async function approvedReservation(): Promise<string> {
  const vehicle = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: {
      licensePlate: `C${Math.random().toString(36).slice(2, 8)}`,
      brand: 'Honda',
      model: 'Civic',
      year: 2023,
      dailyRate: 5200,
      currency: 'DOP',
      categoryId,
    },
  });
  const reservation = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: {
      vehicleId: vehicle.json().id,
      startDate: '2030-10-01',
      endDate: '2030-10-03',
    },
  });
  const approved = await app.inject({
    method: 'POST',
    url: `/api/v1/reservations/${reservation.json().id}/approve`,
    headers: bearer(adminToken),
  });
  expect(approved.statusCode).toBe(200);
  return reservation.json().id as string;
}

it('creates one contract for an approved reservation and serves the PDF', async () => {
  const pendingVehicle = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: {
      licensePlate: 'PEND01',
      brand: 'Ford',
      model: 'Focus',
      year: 2022,
      dailyRate: 3000,
      currency: 'USD',
      categoryId,
    },
  });
  const pending = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: {
      vehicleId: pendingVehicle.json().id,
      startDate: '2030-11-01',
      endDate: '2030-11-02',
    },
  });
  const tooEarly = await app.inject({
    method: 'POST',
    url: '/api/v1/contracts',
    headers: { ...bearer(clientToken), ...multipart([]).headers },
    payload: multipart([
      { name: 'reservationId', value: pending.json().id as string },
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
    ]).payload,
  });
  expect(tooEarly.statusCode).toBe(409);

  const reservationId = await approvedReservation();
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
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/contracts',
    headers: { ...bearer(clientToken), ...form.headers },
    payload: form.payload,
  });
  expect(created.statusCode).toBe(201);
  const contract = created.json();
  expect(contract.reservationId).toBe(reservationId);
  expect(contract.pdfUrl).toBe(`/api/v1/contracts/${contract.id}/pdf`);
  expect(contract.driverLicenseBase64).toBeUndefined();
  expect(contract.signatureBase64).toBeUndefined();
  const [stored] = await app.db
    .select()
    .from(contracts)
    .where(eq(contracts.id, contract.id as string));
  expect(stored).toBeDefined();
  expect(stored).not.toHaveProperty('driverLicenseBase64');
  expect(await app.objectStore.get('contracts', `${contract.id}.pdf`)).toEqual(
    expect.objectContaining({ mime: 'application/pdf' }),
  );
  expect(await app.objectStore.get('licenses', contract.id as string)).toEqual(
    expect.objectContaining({ mime: 'image/jpeg' }),
  );
  expect(
    await app.objectStore.get('signatures', contract.id as string),
  ).toBeNull();

  const duplicate = await app.inject({
    method: 'POST',
    url: '/api/v1/contracts',
    headers: { ...bearer(clientToken), ...form.headers },
    payload: form.payload,
  });
  expect(duplicate.statusCode).toBe(409);

  const hidden = await app.inject({
    method: 'GET',
    url: `/api/v1/contracts/${contract.id}`,
    headers: bearer(otherToken),
  });
  expect(hidden.statusCode).toBe(404);

  const pdf = await app.inject({
    method: 'GET',
    url: contract.pdfUrl as string,
    headers: bearer(clientToken),
  });
  expect(pdf.statusCode).toBe(200);
  expect(pdf.headers['content-type']).toContain('application/pdf');
  expect(pdf.headers['cache-control']).toBe('private, no-store');
  expect(pdf.body.startsWith('%PDF')).toBe(true);

  const adminPdf = await app.inject({
    method: 'GET',
    url: contract.pdfUrl as string,
    headers: bearer(adminToken),
  });
  expect(adminPdf.statusCode).toBe(200);
});

it('pages contracts and keeps the owner and reservation filters', async () => {
  const [client] = await app.db
    .select()
    .from(users)
    .where(eq(users.email, 'client@rentflow.local'));
  const [other] = await app.db
    .select()
    .from(users)
    .where(eq(users.email, 'other@rentflow.local'));
  if (!client || !other) throw new Error('users missing');
  const vehicleId = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: {
      licensePlate: 'CTR1',
      brand: 'Toyota',
      model: 'Corolla',
      year: 2024,
      dailyRate: 4500,
      currency: 'USD',
      categoryId,
    },
  });
  expect(vehicleId.statusCode).toBe(201);
  const vehicle = vehicleId.json().id as string;
  const firstReservation = randomUUID();
  const secondReservation = randomUUID();
  const otherReservation = randomUUID();
  const agencyId = await testAgencyId(app);
  await app.db.insert(reservations).values([
    {
      id: firstReservation,
      agencyId,
      userId: client.id,
      vehicleId: vehicle,
      startDate: '2031-01-01',
      endDate: '2031-01-03',
      totalCost: 9000,
      currency: 'USD',
      status: 'APPROVED',
      createdAt: '2031-01-01T00:00:00.000Z',
    },
    {
      id: secondReservation,
      agencyId,
      userId: client.id,
      vehicleId: vehicle,
      startDate: '2031-02-01',
      endDate: '2031-02-03',
      totalCost: 9000,
      currency: 'USD',
      status: 'APPROVED',
      createdAt: '2031-02-01T00:00:00.000Z',
    },
    {
      id: otherReservation,
      agencyId,
      userId: other.id,
      vehicleId: vehicle,
      startDate: '2031-03-01',
      endDate: '2031-03-03',
      totalCost: 9000,
      currency: 'USD',
      status: 'APPROVED',
      createdAt: '2031-03-01T00:00:00.000Z',
    },
  ]);
  await app.db.insert(contracts).values([
    {
      id: randomUUID(),
      agencyId,
      reservationId: firstReservation,
      pdfUrl: '/api/v1/contracts/one/pdf',
      signedAt: '2031-01-04T00:00:00.000Z',
    },
    {
      id: randomUUID(),
      agencyId,
      reservationId: secondReservation,
      pdfUrl: '/api/v1/contracts/two/pdf',
      signedAt: '2031-02-04T00:00:00.000Z',
    },
    {
      id: randomUUID(),
      agencyId,
      reservationId: otherReservation,
      pdfUrl: '/api/v1/contracts/three/pdf',
      signedAt: '2031-03-04T00:00:00.000Z',
    },
  ]);

  const all = await app.inject({
    method: 'GET',
    url: '/api/v1/contracts',
    headers: bearer(adminToken),
  });
  expect(all.statusCode).toBe(200);
  expect(all.json()).toHaveLength(3);

  const first = await app.inject({
    method: 'GET',
    url: '/api/v1/contracts?pageSize=1',
    headers: bearer(adminToken),
  });
  expect(first.statusCode).toBe(200);
  expect(first.json()).toMatchObject({ page: 1, pageSize: 1, total: 3 });
  expect(first.json().items[0].reservationId).toBe(otherReservation);

  const second = await app.inject({
    method: 'GET',
    url: '/api/v1/contracts?page=2&pageSize=1',
    headers: bearer(adminToken),
  });
  expect(second.json().items[0].reservationId).toBe(secondReservation);

  const past = await app.inject({
    method: 'GET',
    url: '/api/v1/contracts?page=9&pageSize=1',
    headers: bearer(adminToken),
  });
  expect(past.json()).toEqual({ items: [], page: 9, pageSize: 1, total: 3 });

  const own = await app.inject({
    method: 'GET',
    url: '/api/v1/contracts?page=1',
    headers: bearer(clientToken),
  });
  expect(own.json()).toMatchObject({ page: 1, pageSize: 20, total: 2 });

  const filtered = await app.inject({
    method: 'GET',
    url: `/api/v1/contracts?reservationId=${firstReservation}&page=1`,
    headers: bearer(adminToken),
  });
  expect(filtered.json()).toMatchObject({ total: 1, pageSize: 20 });
  expect(filtered.json().items).toHaveLength(1);

  const rejected = await app.inject({
    method: 'GET',
    url: '/api/v1/contracts?pageSize=101',
    headers: bearer(adminToken),
  });
  expect(rejected.statusCode).toBe(400);
  expect(rejected.json().error.code).toBe('VALIDATION_ERROR');
});

it('marks the vehicle RENTED and blocks new reservations after signing', async () => {
  const reservationId = await approvedReservation();
  const reservation = await app.inject({
    method: 'GET',
    url: `/api/v1/reservations/${reservationId}`,
    headers: bearer(clientToken),
  });
  const vehicleId = reservation.json().vehicleId as string;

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

  const vehicle = await app.inject({
    method: 'GET',
    url: `/api/v1/vehicles/${vehicleId}`,
    headers: bearer(adminToken),
  });
  expect(vehicle.json().status).toBe('RENTED');

  const blocked = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(otherToken),
    payload: {
      vehicleId,
      startDate: '2030-11-01',
      endDate: '2030-11-03',
    },
  });
  expect(blocked.statusCode).toBe(409);
  expect(blocked.json().error.code).toBe('VEHICLE_UNAVAILABLE');
});

it('saves the license to the profile on first contract and reuses it on future contracts', async () => {
  const firstReservationId = await approvedReservation();
  const missingLicenseForm = multipart([
    { name: 'reservationId', value: firstReservationId },
    {
      name: 'signature',
      value: tinyPng,
      filename: 'signature.png',
      mime: 'image/png',
    },
  ]);
  const missingLicense = await app.inject({
    method: 'POST',
    url: '/api/v1/contracts',
    headers: { ...bearer(clientToken), ...missingLicenseForm.headers },
    payload: missingLicenseForm.payload,
  });
  expect(missingLicense.statusCode).toBe(400);
  expect(missingLicense.json().error.code).toBe('VALIDATION_ERROR');

  const firstForm = multipart([
    { name: 'reservationId', value: firstReservationId },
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
  const first = await app.inject({
    method: 'POST',
    url: '/api/v1/contracts',
    headers: { ...bearer(clientToken), ...firstForm.headers },
    payload: firstForm.payload,
  });
  expect(first.statusCode).toBe(201);

  const me = await app.inject({
    method: 'GET',
    url: '/api/v1/users/me',
    headers: bearer(clientToken),
  });
  expect(me.statusCode).toBe(200);
  expect(me.json().documentUrl).toBe(`/api/v1/users/${me.json().id}/document`);

  const doc = await app.inject({
    method: 'GET',
    url: me.json().documentUrl as string,
    headers: bearer(clientToken),
  });
  expect(doc.statusCode).toBe(200);
  expect(doc.headers['content-type']).toContain('image/jpeg');
  expect(doc.rawPayload.byteLength).toBeGreaterThan(0);

  const secondReservationId = await approvedReservation();
  const secondForm = multipart([
    { name: 'reservationId', value: secondReservationId },
    {
      name: 'signature',
      value: tinyPng,
      filename: 'signature.png',
      mime: 'image/png',
    },
  ]);
  const second = await app.inject({
    method: 'POST',
    url: '/api/v1/contracts',
    headers: { ...bearer(clientToken), ...secondForm.headers },
    payload: secondForm.payload,
  });
  expect(second.statusCode).toBe(201);
  const held = await app.inject({
    method: 'GET',
    url: `/api/v1/contracts/${second.json().id}/license`,
    headers: bearer(clientToken),
  });
  expect(held.statusCode).toBe(200);
  expect(held.rawPayload.subarray(0, 3)).toEqual(
    Buffer.from([0xff, 0xd8, 0xff]),
  );
});
