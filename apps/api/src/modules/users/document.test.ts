import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { reservations, users, vehicles } from '@rentflow/database';
import { beforeEach, expect, it } from 'vitest';
import {
  bearer,
  insertCategory,
  insertUser,
  login,
  testAgencyId,
  tinyPng,
  useTestApp,
} from '../../test/helpers.js';
import type { AppInstance } from '../../types.js';
import { writeStoredImage } from '../media/storage.js';

const context = useTestApp();
let app: AppInstance;

beforeEach(async () => {
  app = (await context.current()).app;
});

async function seedProfileLicense(userId: string) {
  await writeStoredImage(app.objectStore, 'documents', userId, tinyPng);
  await app.db
    .update(users)
    .set({ documentUrl: `/api/v1/users/${userId}/document` })
    .where(eq(users.id, userId));
}

it('serves a stored profile license from a url', async () => {
  const user = await insertUser(app, {
    email: 'client@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  const token = await login(app, 'client@rentflow.local', 'password123');
  await seedProfileLicense(user.id);
  const documentUrl = `/api/v1/users/${user.id}/document`;

  const image = await app.inject({
    method: 'GET',
    url: documentUrl,
    headers: bearer(token),
  });
  expect(image.statusCode).toBe(200);
  expect(image.headers['content-type']).toContain('image/jpeg');
  expect(image.headers['cache-control']).toBe('private, no-store');
  expect(image.rawPayload.byteLength).toBeGreaterThan(0);
});

it('keeps a driver license private to the owner and admins', async () => {
  const owner = await insertUser(app, {
    email: 'owner@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  await insertUser(app, {
    email: 'other@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  await insertUser(app, {
    email: 'admin@rentflow.local',
    password: 'password123',
    role: 'AGENCY',
  });
  await seedProfileLicense(owner.id);
  const documentUrl = `/api/v1/users/${owner.id}/document`;

  const otherToken = await login(app, 'other@rentflow.local', 'password123');
  const hidden = await app.inject({
    method: 'GET',
    url: documentUrl,
    headers: bearer(otherToken),
  });
  expect(hidden.statusCode).toBe(404);

  const adminToken = await login(app, 'admin@rentflow.local', 'password123');
  const hiddenUntilRental = await app.inject({
    method: 'GET',
    url: documentUrl,
    headers: bearer(adminToken),
  });
  expect(hiddenUntilRental.statusCode).toBe(404);

  const agencyId = await testAgencyId(app);
  const vehicleId = randomUUID();
  await app.db.insert(vehicles).values({
    id: vehicleId,
    agencyId,
    licensePlate: 'DOC001',
    brand: 'Test',
    model: 'Car',
    year: 2024,
    dailyRate: 1000,
    status: 'AVAILABLE',
    categoryId: await insertCategory(app, { agencyId }),
    createdAt: new Date().toISOString(),
  });
  await app.db.insert(reservations).values({
    id: randomUUID(),
    agencyId,
    userId: owner.id,
    vehicleId,
    startDate: '2031-01-01',
    endDate: '2031-01-03',
    totalCost: 2000,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
  });

  const visible = await app.inject({
    method: 'GET',
    url: documentUrl,
    headers: bearer(adminToken),
  });
  expect(visible.statusCode).toBe(200);
});
