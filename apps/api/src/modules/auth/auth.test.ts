import { users } from '@rentflow/database';
import { eq } from 'drizzle-orm';
import { beforeEach, expect, it } from 'vitest';
import { bearer, insertUser, login, useTestApp } from '../../test/helpers.js';
import type { AppInstance } from '../../types.js';

const context = useTestApp();
let app: AppInstance;

beforeEach(async () => {
  app = (await context.current()).app;
});

it('registers a client and never returns the password hash', async () => {
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/register',
    payload: {
      fullName: 'Ada Client',
      email: 'Ada@RentFlow.local',
      password: 'password123',
      phone: '555-0100',
      privacyAccepted: true,
      role: 'AGENCY',
    },
  });

  expect(created.statusCode).toBe(201);
  const body = created.json();
  expect(body.user).toMatchObject({
    email: 'ada@rentflow.local',
    role: 'CLIENT',
    phone: '555-0100',
  });
  expect(body.user.passwordHash).toBeUndefined();
  expect(created.body).not.toContain('password123');
  expect(body.accessToken).toEqual(expect.any(String));

  const [stored] = await app.db
    .select()
    .from(users)
    .where(eq(users.email, 'ada@rentflow.local'))
    .limit(1);
  expect(stored?.passwordHash.startsWith('$argon2')).toBe(true);
  expect(stored?.passwordHash).not.toBe('password123');
  expect(stored?.privacyAcceptedAt).toEqual(expect.any(String));
});

it('rejects register without privacy acceptance', async () => {
  const missing = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/register',
    payload: {
      fullName: 'Ada Client',
      email: 'ada@rentflow.local',
      password: 'password123',
    },
  });
  expect(missing.statusCode).toBe(400);

  const refused = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/register',
    payload: {
      fullName: 'Ada Client',
      email: 'ada@rentflow.local',
      password: 'password123',
      privacyAccepted: false,
    },
  });
  expect(refused.statusCode).toBe(400);
});

it('rejects a duplicate email and invalid login', async () => {
  await insertUser(app, {
    email: 'ada@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });

  const duplicate = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/register',
    payload: {
      fullName: 'Ada',
      email: 'ada@rentflow.local',
      password: 'password123',
      privacyAccepted: true,
    },
  });
  expect(duplicate.statusCode).toBe(400);
  expect(duplicate.json().error.code).toBe('VALIDATION_ERROR');

  const loginResponse = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: 'ada@rentflow.local', password: 'wrong-password' },
  });
  expect(loginResponse.statusCode).toBe(401);
  expect(loginResponse.json().error.code).toBe('INVALID_CREDENTIALS');
});

it('requires a JWT and rejects clients on admin routes', async () => {
  const missing = await app.inject({ method: 'GET', url: '/api/v1/users/me' });
  expect(missing.statusCode).toBe(401);

  const invalid = await app.inject({
    method: 'GET',
    url: '/api/v1/users/me',
    headers: bearer('not-a-token'),
  });
  expect(invalid.statusCode).toBe(401);

  await insertUser(app, {
    email: 'client@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  await insertUser(app, {
    email: 'admin@rentflow.local',
    password: 'password123',
    role: 'AGENCY',
  });
  const clientToken = await login(app, 'client@rentflow.local', 'password123');
  const adminToken = await login(app, 'admin@rentflow.local', 'password123');

  const me = await app.inject({
    method: 'GET',
    url: '/api/v1/users/me',
    headers: bearer(clientToken),
  });
  expect(me.statusCode).toBe(200);
  expect(me.json().email).toBe('client@rentflow.local');
  expect(me.body).not.toContain('passwordHash');

  const forbidden = await app.inject({
    method: 'GET',
    url: '/api/v1/users',
    headers: bearer(clientToken),
  });
  expect(forbidden.statusCode).toBe(403);

  const usersResponse = await app.inject({
    method: 'GET',
    url: '/api/v1/users',
    headers: bearer(adminToken),
  });
  expect(usersResponse.statusCode).toBe(200);
  expect(usersResponse.json()).toHaveLength(1);
  expect(usersResponse.body).not.toContain('passwordHash');
});

it('updates the signed-in profile and password', async () => {
  await insertUser(app, {
    email: 'admin@rentflow.local',
    password: 'password123',
    role: 'AGENCY',
    fullName: 'Old Name',
  });
  const token = await login(app, 'admin@rentflow.local', 'password123');

  const profile = await app.inject({
    method: 'PATCH',
    url: '/api/v1/users/me',
    headers: bearer(token),
    payload: { fullName: 'Elena Vance' },
  });
  expect(profile.statusCode).toBe(200);
  expect(profile.json().fullName).toBe('Elena Vance');
  expect(profile.body).not.toContain('passwordHash');

  const wrong = await app.inject({
    method: 'PATCH',
    url: '/api/v1/users/me/password',
    headers: bearer(token),
    payload: { currentPassword: 'nope', newPassword: 'new-password' },
  });
  expect(wrong.statusCode).toBe(400);
  expect(wrong.json().error.code).toBe('INVALID_CREDENTIALS');

  const changed = await app.inject({
    method: 'PATCH',
    url: '/api/v1/users/me/password',
    headers: bearer(token),
    payload: { currentPassword: 'password123', newPassword: 'new-password' },
  });
  expect(changed.statusCode).toBe(200);
  const nextToken = changed.json().accessToken as string;
  expect(nextToken).toEqual(expect.any(String));

  const stale = await app.inject({
    method: 'GET',
    url: '/api/v1/users/me',
    headers: bearer(token),
  });
  expect(stale.statusCode).toBe(401);

  const oldLogin = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: 'admin@rentflow.local', password: 'password123' },
  });
  expect(oldLogin.statusCode).toBe(401);

  const me = await app.inject({
    method: 'GET',
    url: '/api/v1/users/me',
    headers: bearer(nextToken),
  });
  expect(me.statusCode).toBe(200);
});

it('locks the account after five failed logins', async () => {
  await insertUser(app, {
    email: 'ada@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const failed = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { email: 'ada@rentflow.local', password: 'wrong-password' },
    });
    expect(failed.statusCode).toBe(401);
  }

  const locked = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: 'ada@rentflow.local', password: 'password123' },
  });
  expect(locked.statusCode).toBe(401);
  expect(locked.json().error.code).toBe('INVALID_CREDENTIALS');

  await app.db
    .update(users)
    .set({ lockedUntil: '2000-01-01T00:00:00.000Z' })
    .where(eq(users.email, 'ada@rentflow.local'));

  const unlocked = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: 'ada@rentflow.local', password: 'password123' },
  });
  expect(unlocked.statusCode).toBe(200);
});

it('revokes the access token on logout', async () => {
  await insertUser(app, {
    email: 'client@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  const token = await login(app, 'client@rentflow.local', 'password123');
  const logout = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/logout',
    headers: bearer(token),
  });
  expect(logout.statusCode).toBe(204);

  const me = await app.inject({
    method: 'GET',
    url: '/api/v1/users/me',
    headers: bearer(token),
  });
  expect(me.statusCode).toBe(401);
});
