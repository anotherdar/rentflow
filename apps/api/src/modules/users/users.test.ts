import { randomUUID } from 'node:crypto';
import { reservations, vehicles } from '@rentflow/database';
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

beforeEach(async () => {
  app = context.current().app;
  await insertUser(app, {
    email: 'admin@rentflow.local',
    password: 'password123',
    role: 'ADMIN',
  });
  adminToken = await login(app, 'admin@rentflow.local', 'password123');
});

it('lets an admin create, update, and delete a user', async () => {
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/users',
    headers: bearer(adminToken),
    payload: {
      fullName: 'Alex Mercer',
      email: 'alex@rentflow.local',
      password: 'temporary1',
      phone: '4155550194',
      role: 'CLIENT',
    },
  });

  expect(created.statusCode).toBe(201);
  const user = created.json();
  expect(user).toMatchObject({
    fullName: 'Alex Mercer',
    email: 'alex@rentflow.local',
    role: 'CLIENT',
    phone: '4155550194',
    documentUrl: null,
  });

  const loginAsUser = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: 'alex@rentflow.local', password: 'temporary1' },
  });
  expect(loginAsUser.statusCode).toBe(200);

  const updated = await app.inject({
    method: 'PATCH',
    url: `/api/v1/users/${user.id}`,
    headers: bearer(adminToken),
    payload: {
      fullName: 'Alex M.',
      role: 'ADMIN',
      phone: null,
    },
  });
  expect(updated.statusCode).toBe(200);
  expect(updated.json()).toMatchObject({
    fullName: 'Alex M.',
    role: 'ADMIN',
    phone: null,
  });

  const stillOldPassword = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: 'alex@rentflow.local', password: 'temporary1' },
  });
  expect(stillOldPassword.statusCode).toBe(200);

  const deleted = await app.inject({
    method: 'DELETE',
    url: `/api/v1/users/${user.id}`,
    headers: bearer(adminToken),
  });
  expect(deleted.statusCode).toBe(204);

  const missing = await app.inject({
    method: 'GET',
    url: `/api/v1/users/${user.id}`,
    headers: bearer(adminToken),
  });
  expect(missing.statusCode).toBe(404);
});

it('stores a license uploaded with a new user', async () => {
  const upload = multipart([
    { name: 'fullName', value: 'Maya Lin' },
    { name: 'email', value: 'maya@rentflow.local' },
    { name: 'password', value: 'temporary1' },
    { name: 'role', value: 'CLIENT' },
    {
      name: 'document',
      value: tinyPng,
      filename: 'license.png',
      mime: 'image/png',
    },
  ]);

  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/users',
    headers: { ...bearer(adminToken), ...upload.headers },
    payload: upload.payload,
  });

  expect(created.statusCode).toBe(201);
  const documentUrl = created.json().documentUrl as string;
  expect(documentUrl).toBe(`/api/v1/users/${created.json().id}/document`);

  const image = await app.inject({
    method: 'GET',
    url: documentUrl,
    headers: bearer(adminToken),
  });
  expect(image.statusCode).toBe(200);
  expect(image.headers['content-type']).toContain('image/png');
});

it('rejects a duplicate email and a client creating users', async () => {
  await insertUser(app, {
    email: 'taken@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  const clientToken = await login(app, 'taken@rentflow.local', 'password123');

  const forbidden = await app.inject({
    method: 'POST',
    url: '/api/v1/users',
    headers: bearer(clientToken),
    payload: {
      fullName: 'Other',
      email: 'other@rentflow.local',
      password: 'temporary1',
      role: 'CLIENT',
    },
  });
  expect(forbidden.statusCode).toBe(403);

  const duplicate = await app.inject({
    method: 'POST',
    url: '/api/v1/users',
    headers: bearer(adminToken),
    payload: {
      fullName: 'Taken',
      email: 'taken@rentflow.local',
      password: 'temporary1',
      role: 'CLIENT',
    },
  });
  expect(duplicate.statusCode).toBe(409);
  expect(duplicate.json().error.code).toBe('EMAIL_IN_USE');
});

it('blocks deleting the signed-in admin or a user with reservations', async () => {
  const me = await app.inject({
    method: 'GET',
    url: '/api/v1/users/me',
    headers: bearer(adminToken),
  });
  const self = await app.inject({
    method: 'DELETE',
    url: `/api/v1/users/${me.json().id}`,
    headers: bearer(adminToken),
  });
  expect(self.statusCode).toBe(409);
  expect(self.json().error.code).toBe('CANNOT_DELETE_SELF');

  const client = await insertUser(app, {
    email: 'driver@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  const vehicleId = randomUUID();
  app.db
    .insert(vehicles)
    .values({
      id: vehicleId,
      licensePlate: 'USR001',
      brand: 'Test',
      model: 'Car',
      year: 2024,
      dailyRate: 1000,
      status: 'AVAILABLE',
      categoryId: insertCategory(app),
      createdAt: new Date().toISOString(),
    })
    .run();
  app.db
    .insert(reservations)
    .values({
      id: randomUUID(),
      userId: client.id,
      vehicleId,
      startDate: '2026-12-01',
      endDate: '2026-12-03',
      totalCost: 2000,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    })
    .run();

  const blocked = await app.inject({
    method: 'DELETE',
    url: `/api/v1/users/${client.id}`,
    headers: bearer(adminToken),
  });
  expect(blocked.statusCode).toBe(409);
  expect(blocked.json().error.code).toBe('USER_IN_USE');
});
