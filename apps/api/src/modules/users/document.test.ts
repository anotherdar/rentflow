import { beforeEach, expect, it } from 'vitest';
import {
  bearer,
  insertUser,
  login,
  multipart,
  tinyPng,
  useTestApp,
} from '../../test/helpers.js';
import type { AppInstance } from '../../types.js';

const context = useTestApp();
let app: AppInstance;

beforeEach(async () => {
  app = (await context.current()).app;
});

it('stores one driver license and serves it from a url', async () => {
  const user = await insertUser(app, {
    email: 'client@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  const token = await login(app, 'client@rentflow.local', 'password123');
  const upload = multipart([
    {
      name: 'document',
      value: tinyPng,
      filename: 'license.png',
      mime: 'image/png',
    },
  ]);

  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/users/me/document',
    headers: { ...bearer(token), ...upload.headers },
    payload: upload.payload,
  });

  expect(created.statusCode).toBe(200);
  const documentUrl = `/api/v1/users/${user.id}/document`;
  expect(created.json().documentUrl).toBe(documentUrl);

  const image = await app.inject({
    method: 'GET',
    url: documentUrl,
    headers: bearer(token),
  });
  expect(image.statusCode).toBe(200);
  expect(image.headers['content-type']).toContain('image/png');
  expect(image.headers['cache-control']).toBe('private, no-store');
  expect(image.rawPayload.equals(tinyPng)).toBe(true);

  const replacement = Buffer.from(tinyPng);
  replacement[0] = 1;
  const again = multipart([
    {
      name: 'document',
      value: replacement,
      filename: 'license.jpg',
      mime: 'image/jpeg',
    },
  ]);
  const replaced = await app.inject({
    method: 'POST',
    url: '/api/v1/users/me/document',
    headers: { ...bearer(token), ...again.headers },
    payload: again.payload,
  });
  expect(replaced.statusCode).toBe(200);
  expect(replaced.json().documentUrl).toBe(documentUrl);

  const next = await app.inject({
    method: 'GET',
    url: documentUrl,
    headers: bearer(token),
  });
  expect(next.headers['content-type']).toContain('image/jpeg');
  expect(next.rawPayload.equals(replacement)).toBe(true);
});

it('keeps a driver license private to the owner and admins', async () => {
  await insertUser(app, {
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
  const ownerToken = await login(app, 'owner@rentflow.local', 'password123');
  const upload = multipart([
    {
      name: 'document',
      value: tinyPng,
      filename: 'license.png',
      mime: 'image/png',
    },
  ]);
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/users/me/document',
    headers: { ...bearer(ownerToken), ...upload.headers },
    payload: upload.payload,
  });
  const documentUrl = created.json().documentUrl as string;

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
