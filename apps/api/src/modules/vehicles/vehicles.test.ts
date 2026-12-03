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
  adminToken = await login(app, 'admin@rentflow.local', 'password123');
  categoryId = await insertCategory(app);
});

function vehicleBody(extra: Record<string, unknown> = {}) {
  return {
    licensePlate: 'abc123',
    brand: 'Toyota',
    model: 'Corolla',
    year: 2024,
    dailyRate: 4500,
    currency: 'USD',
    categoryId,
    ...extra,
  };
}

it('lets an admin manage vehicles and keeps the catalog public', async () => {
  const clientToken = await login(app, 'client@rentflow.local', 'password123');
  const forbidden = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(clientToken),
    payload: vehicleBody(),
  });
  expect(forbidden.statusCode).toBe(403);

  const unauthenticated = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    payload: vehicleBody(),
  });
  expect(unauthenticated.statusCode).toBe(401);

  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: vehicleBody(),
  });
  expect(created.statusCode).toBe(201);
  expect(created.json()).toMatchObject({
    licensePlate: 'ABC123',
    status: 'AVAILABLE',
    dailyRate: 4500,
  });
  const id = created.json().id as string;

  const listed = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles?status=AVAILABLE',
  });
  expect(listed.statusCode).toBe(200);
  expect(listed.json()).toHaveLength(1);

  const updated = await app.inject({
    method: 'PATCH',
    url: `/api/v1/vehicles/${id}`,
    headers: bearer(adminToken),
    payload: { status: 'MAINTENANCE' },
  });
  expect(updated.statusCode).toBe(200);
  expect(updated.json().status).toBe('MAINTENANCE');

  const removed = await app.inject({
    method: 'DELETE',
    url: `/api/v1/vehicles/${id}`,
    headers: bearer(adminToken),
  });
  expect(removed.statusCode).toBe(204);

  const missing = await app.inject({
    method: 'GET',
    url: `/api/v1/vehicles/${id}`,
  });
  expect(missing.statusCode).toBe(404);
});

it('stores DOP or USD on the vehicle and returns it', async () => {
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: vehicleBody({ currency: 'DOP' }),
  });
  expect(created.statusCode).toBe(201);
  expect(created.json().currency).toBe('DOP');

  const listed = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles',
  });
  expect(listed.json()[0].currency).toBe('DOP');

  const rejected = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: vehicleBody({ licensePlate: 'badcur', currency: 'EUR' }),
  });
  expect(rejected.statusCode).toBe(400);
});

it('registers a vehicle from a pasted image url', async () => {
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: vehicleBody({ imageUrl: 'https://cdn.example/car.jpg' }),
  });

  expect(created.statusCode).toBe(201);
  expect(created.json().imageUrl).toBe('https://cdn.example/car.jpg');
});

it('registers a vehicle from an image file and serves that url', async () => {
  const upload = multipart([
    { name: 'licensePlate', value: 'file01' },
    { name: 'brand', value: 'Toyota' },
    { name: 'model', value: 'Corolla' },
    { name: 'year', value: '2024' },
    { name: 'dailyRate', value: '4500' },
    { name: 'currency', value: 'USD' },
    { name: 'categoryId', value: categoryId },
    {
      name: 'image',
      value: tinyPng,
      filename: 'car.png',
      mime: 'image/png',
    },
  ]);

  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: { ...bearer(adminToken), ...upload.headers },
    payload: upload.payload,
  });

  expect(created.statusCode).toBe(201);
  const imageUrl = created.json().imageUrl as string;
  expect(imageUrl).toBe(`/api/v1/vehicles/${created.json().id}/image`);

  const image = await app.inject({ method: 'GET', url: imageUrl });
  expect(image.statusCode).toBe(200);
  expect(image.headers['content-type']).toContain('image/png');
  expect(image.rawPayload.equals(tinyPng)).toBe(true);
});

it('rejects a new inactive category and keeps one already assigned', async () => {
  const inactiveId = await insertCategory(app, {
    name: 'Pickup',
    status: 'INACTIVE',
  });
  const rejected = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: vehicleBody({ licensePlate: 'inact1', categoryId: inactiveId }),
  });
  expect(rejected.statusCode).toBe(400);

  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: vehicleBody({ licensePlate: 'keep01' }),
  });
  expect(created.statusCode).toBe(201);

  const retired = await app.inject({
    method: 'PATCH',
    url: `/api/v1/vehicle-categories/${categoryId}`,
    headers: bearer(adminToken),
    payload: { status: 'INACTIVE' },
  });
  expect(retired.statusCode).toBe(200);

  const kept = await app.inject({
    method: 'PATCH',
    url: `/api/v1/vehicles/${created.json().id}`,
    headers: bearer(adminToken),
    payload: { brand: 'Honda' },
  });
  expect(kept.statusCode).toBe(200);
  expect(kept.json().categoryId).toBe(categoryId);

  const switched = await app.inject({
    method: 'PATCH',
    url: `/api/v1/vehicles/${created.json().id}`,
    headers: bearer(adminToken),
    payload: { categoryId: inactiveId },
  });
  expect(switched.statusCode).toBe(400);
});
