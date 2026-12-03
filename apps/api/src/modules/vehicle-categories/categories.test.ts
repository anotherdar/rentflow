import { beforeEach, expect, it } from 'vitest';
import { bearer, insertUser, login, useTestApp } from '../../test/helpers.js';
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
  await insertUser(app, {
    email: 'client@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  adminToken = await login(app, 'admin@rentflow.local', 'password123');
});

it('lets an admin create, rename, and delete a category', async () => {
  const clientToken = await login(app, 'client@rentflow.local', 'password123');
  const forbidden = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicle-categories',
    headers: bearer(clientToken),
    payload: { name: 'Pickup' },
  });
  expect(forbidden.statusCode).toBe(403);

  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicle-categories',
    headers: bearer(adminToken),
    payload: {
      name: '  Pickup ',
      description: 'Open-bed haulers',
    },
  });
  expect(created.statusCode).toBe(201);
  expect(created.json()).toMatchObject({
    name: 'Pickup',
    description: 'Open-bed haulers',
    status: 'ACTIVE',
    vehicleCount: 0,
  });

  const duplicate = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicle-categories',
    headers: bearer(adminToken),
    payload: { name: 'pickup' },
  });
  expect(duplicate.statusCode).toBe(409);
  expect(duplicate.json().error.code).toBe('CATEGORY_NAME_IN_USE');

  const renamed = await app.inject({
    method: 'PATCH',
    url: `/api/v1/vehicle-categories/${created.json().id}`,
    headers: bearer(adminToken),
    payload: { name: 'Truck', status: 'INACTIVE' },
  });
  expect(renamed.statusCode).toBe(200);
  expect(renamed.json()).toMatchObject({
    name: 'Truck',
    status: 'INACTIVE',
    vehicleCount: 0,
  });

  const removed = await app.inject({
    method: 'DELETE',
    url: `/api/v1/vehicle-categories/${created.json().id}`,
    headers: bearer(adminToken),
  });
  expect(removed.statusCode).toBe(204);

  const listed = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicle-categories',
    headers: bearer(adminToken),
  });
  expect(listed.statusCode).toBe(200);
  expect(listed.json()).toEqual([]);
});

it('refuses to delete a category that vehicles still use', async () => {
  const category = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicle-categories',
    headers: bearer(adminToken),
    payload: { name: 'Sedan' },
  });
  const vehicle = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: {
      licensePlate: 'CAT001',
      brand: 'Toyota',
      model: 'Corolla',
      year: 2024,
      dailyRate: 4500,
      currency: 'USD',
      categoryId: category.json().id,
    },
  });
  expect(vehicle.statusCode).toBe(201);

  const blocked = await app.inject({
    method: 'DELETE',
    url: `/api/v1/vehicle-categories/${category.json().id}`,
    headers: bearer(adminToken),
  });
  expect(blocked.statusCode).toBe(409);
  expect(blocked.json().error.code).toBe('CATEGORY_IN_USE');

  const renamed = await app.inject({
    method: 'PATCH',
    url: `/api/v1/vehicle-categories/${category.json().id}`,
    headers: bearer(adminToken),
    payload: { name: 'City sedan' },
  });
  expect(renamed.statusCode).toBe(200);

  const listed = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicle-categories',
    headers: bearer(adminToken),
  });
  expect(listed.json()).toMatchObject([
    { name: 'City sedan', vehicleCount: 1 },
  ]);
});
