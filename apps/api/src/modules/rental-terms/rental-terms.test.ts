import { beforeEach, expect, it } from 'vitest';
import {
  bearer,
  insertUser,
  login,
  testAgencyId,
  useTestApp,
} from '../../test/helpers.js';
import type { AppInstance } from '../../types.js';

const context = useTestApp();
let app: AppInstance;
let adminToken: string;
let clientToken: string;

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
  clientToken = await login(app, 'client@rentflow.local', 'password123');
});

it('lets a signed-in user read terms and an admin update them', async () => {
  const unread = await app.inject({
    method: 'GET',
    url: '/api/v1/rental-terms',
  });
  expect(unread.statusCode).toBe(401);

  const agencyId = await testAgencyId(app);
  const initial = await app.inject({
    method: 'GET',
    url: `/api/v1/rental-terms?agencyId=${agencyId}`,
    headers: bearer(clientToken),
  });
  expect(initial.statusCode).toBe(200);
  expect(initial.json().body).toContain('{{dates}}');

  const forbidden = await app.inject({
    method: 'PATCH',
    url: '/api/v1/rental-terms',
    headers: bearer(clientToken),
    payload: { body: 'Client cannot edit' },
  });
  expect(forbidden.statusCode).toBe(403);

  const updated = await app.inject({
    method: 'PATCH',
    url: '/api/v1/rental-terms',
    headers: bearer(adminToken),
    payload: {
      body: 'Unlimited mileage for {{dates}}. Return with 20% battery.',
    },
  });
  expect(updated.statusCode).toBe(200);
  expect(updated.json()).toMatchObject({
    body: 'Unlimited mileage for {{dates}}. Return with 20% battery.',
  });
  expect(typeof updated.json().updatedAt).toBe('string');

  const reread = await app.inject({
    method: 'GET',
    url: `/api/v1/rental-terms?agencyId=${agencyId}`,
    headers: bearer(clientToken),
  });
  expect(reread.statusCode).toBe(200);
  expect(reread.json().body).toBe(
    'Unlimited mileage for {{dates}}. Return with 20% battery.',
  );
});
