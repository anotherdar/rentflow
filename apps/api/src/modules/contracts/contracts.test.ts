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
    role: 'ADMIN',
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
  expect(contract.signatureBase64).toBe(tinyPng.toString('base64'));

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
  expect(pdf.body.startsWith('%PDF')).toBe(true);

  const adminPdf = await app.inject({
    method: 'GET',
    url: contract.pdfUrl as string,
    headers: bearer(adminToken),
  });
  expect(adminPdf.statusCode).toBe(200);
});
