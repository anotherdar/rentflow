import { randomUUID } from 'node:crypto';
import { reservations, users, vehicles } from '@rentflow/database';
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
import { hashPassword } from '../../security/password.js';
import type { AppInstance } from '../../types.js';

const context = useTestApp();
let app: AppInstance;
let adminToken: string;

beforeEach(async () => {
  app = (await context.current()).app;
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
  expect(image.headers['content-type']).toContain('image/jpeg');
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
  await app.db.insert(vehicles).values({
    id: vehicleId,
    licensePlate: 'USR001',
    brand: 'Test',
    model: 'Car',
    year: 2024,
    dailyRate: 1000,
    status: 'AVAILABLE',
    categoryId: await insertCategory(app),
    createdAt: new Date().toISOString(),
  });
  await app.db.insert(reservations).values({
    id: randomUUID(),
    userId: client.id,
    vehicleId,
    startDate: '2026-12-01',
    endDate: '2026-12-03',
    totalCost: 2000,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
  });

  const blocked = await app.inject({
    method: 'DELETE',
    url: `/api/v1/users/${client.id}`,
    headers: bearer(adminToken),
  });
  expect(blocked.statusCode).toBe(409);
  expect(blocked.json().error.code).toBe('USER_IN_USE');
});

it('pages users only when page or pageSize is sent', async () => {
  const passwordHash = await hashPassword('password123');
  await app.db.insert(users).values([
    {
      id: randomUUID(),
      fullName: 'Older',
      email: 'older@rentflow.local',
      passwordHash,
      role: 'CLIENT',
      phone: null,
      createdAt: '2020-01-01T00:00:00.000Z',
    },
    {
      id: randomUUID(),
      fullName: 'Newer',
      email: 'newer@rentflow.local',
      passwordHash,
      role: 'CLIENT',
      phone: null,
      createdAt: '2020-06-01T00:00:00.000Z',
    },
  ]);

  const all = await app.inject({
    method: 'GET',
    url: '/api/v1/users',
    headers: bearer(adminToken),
  });
  expect(all.statusCode).toBe(200);
  expect(all.json()).toHaveLength(3);
  expect(all.json()[0].email).toBe('admin@rentflow.local');

  const first = await app.inject({
    method: 'GET',
    url: '/api/v1/users?pageSize=1',
    headers: bearer(adminToken),
  });
  expect(first.statusCode).toBe(200);
  expect(first.json()).toMatchObject({ page: 1, pageSize: 1, total: 3 });
  expect(first.json().items[0].email).toBe('admin@rentflow.local');

  const second = await app.inject({
    method: 'GET',
    url: '/api/v1/users?page=2&pageSize=1',
    headers: bearer(adminToken),
  });
  expect(second.json().items[0].email).toBe('newer@rentflow.local');

  const past = await app.inject({
    method: 'GET',
    url: '/api/v1/users?page=9&pageSize=1',
    headers: bearer(adminToken),
  });
  expect(past.json()).toEqual({ items: [], page: 9, pageSize: 1, total: 3 });

  const sized = await app.inject({
    method: 'GET',
    url: '/api/v1/users?page=1',
    headers: bearer(adminToken),
  });
  expect(sized.json().pageSize).toBe(20);
  expect(sized.json().items).toHaveLength(3);

  const rejected = await app.inject({
    method: 'GET',
    url: '/api/v1/users?pageSize=101',
    headers: bearer(adminToken),
  });
  expect(rejected.statusCode).toBe(400);
  expect(rejected.json().error.code).toBe('VALIDATION_ERROR');
});
