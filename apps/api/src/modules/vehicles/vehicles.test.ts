import { randomUUID } from 'node:crypto';
import { vehicles } from '@rentflow/database';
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
    headers: bearer(adminToken),
  });
  expect(listed.statusCode).toBe(200);
  expect(listed.json()).toHaveLength(1);

  const publicList = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles',
  });
  expect(publicList.statusCode).toBe(401);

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

it('returns id, brand, model, year, and imageUrl when GET /vehicles/:id has no token', async () => {
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: vehicleBody({ licensePlate: 'pub001' }),
  });
  expect(created.statusCode).toBe(201);
  const id = created.json().id as string;

  const anonymous = await app.inject({
    method: 'GET',
    url: `/api/v1/vehicles/${id}`,
  });
  expect(anonymous.statusCode).toBe(200);
  expect(anonymous.json()).toMatchObject({
    id,
    brand: 'Toyota',
    model: 'Corolla',
    year: 2024,
    imageUrl: null,
  });
  expect(anonymous.json().agencyId).toEqual(expect.any(String));
  expect(anonymous.json().agencySlug).toEqual(expect.any(String));
  expect(anonymous.json().agencyName).toEqual(expect.any(String));

  const clientToken = await login(app, 'client@rentflow.local', 'password123');
  const signedIn = await app.inject({
    method: 'GET',
    url: `/api/v1/vehicles/${id}`,
    headers: bearer(clientToken),
  });
  expect(signedIn.statusCode).toBe(200);
  expect(signedIn.json()).toMatchObject({
    id,
    licensePlate: 'PUB001',
    brand: 'Toyota',
  });

  const stale = await app.inject({
    method: 'GET',
    url: `/api/v1/vehicles/${id}`,
    headers: bearer('not-a-token'),
  });
  expect(stale.statusCode).toBe(401);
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
    headers: bearer(adminToken),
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

it('rejects a vehicle image url that is not an API path', async () => {
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: vehicleBody({ imageUrl: 'https://cdn.example/car.jpg' }),
  });

  expect(created.statusCode).toBe(400);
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
  expect(imageUrl).toMatch(
    new RegExp(`^/api/v1/vehicles/${created.json().id}/image\\?v=\\d+$`),
  );

  const image = await app.inject({ method: 'GET', url: imageUrl });
  expect(image.statusCode).toBe(200);
  expect(image.headers['content-type']).toContain('image/webp');
  expect(image.headers['cache-control']).toBe('public, max-age=86400');
  expect(image.rawPayload.byteLength).toBeGreaterThan(0);

  const again = multipart([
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
  const replaced = await app.inject({
    method: 'PATCH',
    url: `/api/v1/vehicles/${created.json().id}`,
    headers: { ...bearer(adminToken), ...again.headers },
    payload: again.payload,
  });
  expect(replaced.statusCode).toBe(200);
  const nextUrl = replaced.json().imageUrl as string;
  expect(nextUrl).toMatch(
    new RegExp(`^/api/v1/vehicles/${created.json().id}/image\\?v=\\d+$`),
  );
  expect(nextUrl).not.toBe(imageUrl);

  const next = await app.inject({ method: 'GET', url: nextUrl });
  expect(next.statusCode).toBe(200);
  expect(next.headers['content-type']).toContain('image/webp');
  expect(next.rawPayload.byteLength).toBeGreaterThan(0);

  const storedId = created.json().id as string;
  expect(await app.objectStore.get('vehicles', storedId)).not.toBeNull();
  const removed = await app.inject({
    method: 'DELETE',
    url: `/api/v1/vehicles/${storedId}`,
    headers: bearer(adminToken),
  });
  expect(removed.statusCode).toBe(204);
  expect(await app.objectStore.get('vehicles', storedId)).toBeNull();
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

it('pages available vehicles for the public catalog', async () => {
  const suvId = await insertCategory(app, { name: 'SUV' });
  const sedan = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: vehicleBody({ licensePlate: 'sedan1', model: 'Corolla' }),
  });
  const suv = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: vehicleBody({
      licensePlate: 'suv001',
      brand: 'Honda',
      model: 'CR-V',
      categoryId: suvId,
    }),
  });
  const hidden = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
    payload: vehicleBody({ licensePlate: 'shop01', status: 'MAINTENANCE' }),
  });
  expect(sedan.statusCode).toBe(201);
  expect(suv.statusCode).toBe(201);
  expect(hidden.statusCode).toBe(201);

  const first = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles/catalog?pageSize=1',
  });
  expect(first.statusCode).toBe(200);
  expect(first.json().items).toHaveLength(1);
  expect(first.json()).toMatchObject({ page: 1, pageSize: 1, total: 2 });
  expect(first.json().items[0].categoryName).toEqual(expect.any(String));

  const second = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles/catalog?page=2&pageSize=1',
  });
  expect(second.json().items).toHaveLength(1);
  expect(second.json().total).toBe(2);
  expect([first.json().items[0].id, second.json().items[0].id].sort()).toEqual(
    [sedan.json().id, suv.json().id].sort(),
  );

  const past = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles/catalog?page=3&pageSize=1',
  });
  expect(past.json().items).toEqual([]);
  expect(past.json().total).toBe(2);

  const byModel = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles/catalog?q=cr-v',
  });
  expect(byModel.json().items).toEqual([
    expect.objectContaining({
      brand: 'Honda',
      model: 'CR-V',
      categoryName: 'SUV',
    }),
  ]);

  const byType = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles/catalog?q=suv',
  });
  expect(byType.json().items).toHaveLength(1);
  expect(byType.json().items[0].id).toBe(suv.json().id);

  const byCategory = await app.inject({
    method: 'GET',
    url: `/api/v1/vehicles/catalog?categoryId=${suvId}`,
  });
  expect(byCategory.json().items).toHaveLength(1);

  const badPage = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles/catalog?pageSize=101',
  });
  expect(badPage.statusCode).toBe(400);
});

it('pages vehicles only when page or pageSize is sent', async () => {
  const agencyId = await testAgencyId(app);
  await app.db.insert(vehicles).values([
    {
      id: randomUUID(),
      agencyId,
      licensePlate: 'OLD1',
      brand: 'Toyota',
      model: 'Corolla',
      year: 2020,
      dailyRate: 4500,
      currency: 'USD',
      status: 'AVAILABLE',
      categoryId,
      imageUrl: null,
      createdAt: '2024-01-01T00:00:00.000Z',
    },
    {
      id: randomUUID(),
      agencyId,
      licensePlate: 'MID1',
      brand: 'Toyota',
      model: 'Corolla',
      year: 2021,
      dailyRate: 4500,
      currency: 'USD',
      status: 'AVAILABLE',
      categoryId,
      imageUrl: null,
      createdAt: '2024-01-02T00:00:00.000Z',
    },
    {
      id: randomUUID(),
      agencyId,
      licensePlate: 'NEW1',
      brand: 'Toyota',
      model: 'Corolla',
      year: 2022,
      dailyRate: 4500,
      currency: 'USD',
      status: 'MAINTENANCE',
      categoryId,
      imageUrl: null,
      createdAt: '2024-01-03T00:00:00.000Z',
    },
  ]);

  const all = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles',
    headers: bearer(adminToken),
  });
  expect(all.statusCode).toBe(200);
  expect(all.json()).toHaveLength(3);
  expect(all.json()[0].licensePlate).toBe('NEW1');

  const available = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles?status=AVAILABLE',
    headers: bearer(adminToken),
  });
  expect(available.json()).toHaveLength(2);

  const first = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles?status=AVAILABLE&pageSize=1',
    headers: bearer(adminToken),
  });
  expect(first.statusCode).toBe(200);
  expect(first.json()).toMatchObject({ page: 1, pageSize: 1, total: 2 });
  expect(first.json().items[0].licensePlate).toBe('MID1');

  const second = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles?page=2&pageSize=1',
    headers: bearer(adminToken),
  });
  expect(second.json().items[0].licensePlate).toBe('MID1');

  const past = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles?page=9&pageSize=1',
    headers: bearer(adminToken),
  });
  expect(past.json()).toEqual({ items: [], page: 9, pageSize: 1, total: 3 });

  const sized = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles?page=1',
    headers: bearer(adminToken),
  });
  expect(sized.json().pageSize).toBe(20);
  expect(sized.json().items).toHaveLength(3);

  const rejected = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles?pageSize=101',
    headers: bearer(adminToken),
  });
  expect(rejected.statusCode).toBe(400);
  expect(rejected.json().error.code).toBe('VALIDATION_ERROR');
});
