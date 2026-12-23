import { eq } from 'drizzle-orm';
import { users } from '@rentflow/database';
import { beforeEach, expect, it } from 'vitest';
import {
  bearer,
  insertUser,
  login,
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
    role: 'ADMIN',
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
  const visible = await app.inject({
    method: 'GET',
    url: documentUrl,
    headers: bearer(adminToken),
  });
  expect(visible.statusCode).toBe(200);
});
