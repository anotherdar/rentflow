import { randomUUID } from 'node:crypto';
import {
  contracts,
  reservations,
  users,
  vehicles,
} from '@rentflow/database';
import { eq } from 'drizzle-orm';
import { beforeEach, expect, it } from 'vitest';
import {
  bearer,
  insertAgency,
  insertCategory,
  insertUser,
  login,
  useTestApp,
} from '../../test/helpers.js';
import type { AppInstance } from '../../types.js';

const context = useTestApp();
let app: AppInstance;
let ownerToken: string;
let ownerId: string;

async function insertVehicle(
  agencyId: string,
  plate: string,
  currency: 'DOP' | 'USD' = 'USD',
  status:
    | 'AVAILABLE'
    | 'RENTED'
    | 'INSPECTION'
    | 'CLEANING'
    | 'MAINTENANCE' = 'AVAILABLE',
): Promise<string> {
  const id = randomUUID();
  await app.db.insert(vehicles).values({
    id,
    agencyId,
    licensePlate: plate,
    brand: 'Toyota',
    model: 'Corolla',
    year: 2024,
    dailyRate: 4500,
    currency,
    status,
    categoryId: await insertCategory(app, { agencyId, name: `Cat ${plate}` }),
    createdAt: new Date().toISOString(),
  });
  return id;
}

beforeEach(async () => {
  app = (await context.current()).app;
  const owner = await insertUser(app, {
    email: 'owner@rentflow.local',
    password: 'password123',
    role: 'OWNER',
  });
  ownerId = owner.id;
  ownerToken = await login(app, 'owner@rentflow.local', 'password123');
});

it('forbids agency staff and clients on owner routes', async () => {
  await insertUser(app, {
    email: 'agency@rentflow.local',
    password: 'password123',
    role: 'AGENCY',
  });
  await insertUser(app, {
    email: 'staff@rentflow.local',
    password: 'password123',
    role: 'STAFF',
  });
  await insertUser(app, {
    email: 'client@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  const agencyToken = await login(app, 'agency@rentflow.local', 'password123');
  const staffToken = await login(app, 'staff@rentflow.local', 'password123');
  const clientToken = await login(app, 'client@rentflow.local', 'password123');

  for (const token of [agencyToken, staffToken, clientToken]) {
    const listed = await app.inject({
      method: 'GET',
      url: '/api/v1/owner/agencies',
      headers: bearer(token),
    });
    expect(listed.statusCode).toBe(403);
    const usersListed = await app.inject({
      method: 'GET',
      url: '/api/v1/owner/users',
      headers: bearer(token),
    });
    expect(usersListed.statusCode).toBe(403);
    const report = await app.inject({
      method: 'GET',
      url: '/api/v1/owner/report',
      headers: bearer(token),
    });
    expect(report.statusCode).toBe(403);
  }
});

it('lets owner staff list agencies and users across agencies', async () => {
  const first = await insertAgency(app, { name: 'Alpha Rent', slug: 'alpha-rent' });
  const second = await insertAgency(app, {
    name: 'Beta Rent',
    slug: 'beta-rent',
  });
  await insertUser(app, {
    email: 'alpha@rentflow.local',
    password: 'password123',
    role: 'AGENCY',
    agencyId: first,
  });
  await insertUser(app, {
    email: 'beta@rentflow.local',
    password: 'password123',
    role: 'AGENCY',
    agencyId: second,
  });
  await insertUser(app, {
    email: 'owner-staff@rentflow.local',
    password: 'password123',
    role: 'STAFF',
    agencyId: null,
  });
  const staffToken = await login(
    app,
    'owner-staff@rentflow.local',
    'password123',
  );

  const agencies = await app.inject({
    method: 'GET',
    url: '/api/v1/owner/agencies',
    headers: bearer(staffToken),
  });
  expect(agencies.statusCode).toBe(200);
  const agencyIds = agencies.json().map((row: { id: string }) => row.id);
  expect(agencyIds).toEqual(expect.arrayContaining([first, second]));

  const listed = await app.inject({
    method: 'GET',
    url: '/api/v1/owner/users',
    headers: bearer(staffToken),
  });
  expect(listed.statusCode).toBe(200);
  const emails = listed.json().map((row: { email: string }) => row.email);
  expect(emails).toEqual(
    expect.arrayContaining([
      'owner@rentflow.local',
      'alpha@rentflow.local',
      'beta@rentflow.local',
      'owner-staff@rentflow.local',
    ]),
  );
});

it('lets a created owner staff use the same owner routes', async () => {
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/owner/users',
    headers: bearer(ownerToken),
    payload: {
      fullName: 'Child Staff',
      email: 'child@rentflow.local',
      password: 'password123',
      phone: '809-555-0101',
    },
  });
  expect(created.statusCode).toBe(201);
  expect(created.json()).toMatchObject({
    email: 'child@rentflow.local',
    role: 'STAFF',
    agencyId: null,
    phone: '809-555-0101',
  });
  expect(created.json().documentUrl).toBeUndefined();

  const childToken = await login(app, 'child@rentflow.local', 'password123');
  const listed = await app.inject({
    method: 'GET',
    url: '/api/v1/owner/agencies',
    headers: bearer(childToken),
  });
  expect(listed.statusCode).toBe(200);

  const report = await app.inject({
    method: 'GET',
    url: '/api/v1/owner/report',
    headers: bearer(childToken),
  });
  expect(report.statusCode).toBe(200);
});

it('suspends and restores a user and kills the session', async () => {
  const client = await insertUser(app, {
    email: 'driver@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  const clientToken = await login(app, 'driver@rentflow.local', 'password123');

  const suspended = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/users/${client.id}/suspend`,
    headers: bearer(ownerToken),
  });
  expect(suspended.statusCode).toBe(200);
  expect(suspended.json().suspendedAt).toEqual(expect.any(String));

  const again = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/users/${client.id}/suspend`,
    headers: bearer(ownerToken),
  });
  expect(again.statusCode).toBe(409);

  const loginSuspended = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: 'driver@rentflow.local', password: 'password123' },
  });
  expect(loginSuspended.statusCode).toBe(401);
  expect(loginSuspended.json().error.code).toBe('INVALID_CREDENTIALS');

  const stale = await app.inject({
    method: 'GET',
    url: '/api/v1/users/me',
    headers: bearer(clientToken),
  });
  expect(stale.statusCode).toBe(401);

  const restored = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/users/${client.id}/restore`,
    headers: bearer(ownerToken),
  });
  expect(restored.statusCode).toBe(200);
  expect(restored.json().suspendedAt).toBeNull();

  const restoreAgain = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/users/${client.id}/restore`,
    headers: bearer(ownerToken),
  });
  expect(restoreAgain.statusCode).toBe(409);

  const loginRestored = await login(
    app,
    'driver@rentflow.local',
    'password123',
  );
  expect(loginRestored).toEqual(expect.any(String));
});

it('refuses to suspend the last owner or the signed-in owner', async () => {
  const self = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/users/${ownerId}/suspend`,
    headers: bearer(ownerToken),
  });
  expect(self.statusCode).toBe(409);

  const second = await insertUser(app, {
    email: 'owner2@rentflow.local',
    password: 'password123',
    role: 'OWNER',
  });
  const secondToken = await login(app, 'owner2@rentflow.local', 'password123');

  const suspended = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/users/${ownerId}/suspend`,
    headers: bearer(secondToken),
  });
  expect(suspended.statusCode).toBe(200);

  await insertUser(app, {
    email: 'owner-staff@rentflow.local',
    password: 'password123',
    role: 'STAFF',
    agencyId: null,
  });
  const staffToken = await login(
    app,
    'owner-staff@rentflow.local',
    'password123',
  );
  const last = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/users/${second.id}/suspend`,
    headers: bearer(staffToken),
  });
  expect(last.statusCode).toBe(409);
});

it('unlocks a locked account', async () => {
  const client = await insertUser(app, {
    email: 'locked@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const failed = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { email: 'locked@rentflow.local', password: 'wrong-password' },
    });
    expect(failed.statusCode).toBe(401);
  }

  const stillLocked = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: 'locked@rentflow.local', password: 'password123' },
  });
  expect(stillLocked.statusCode).toBe(401);

  const unlocked = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/users/${client.id}/unlock`,
    headers: bearer(ownerToken),
  });
  expect(unlocked.statusCode).toBe(200);
  expect(unlocked.json().lockedUntil).toBeNull();

  const again = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/users/${client.id}/unlock`,
    headers: bearer(ownerToken),
  });
  expect(again.statusCode).toBe(409);

  const loggedIn = await login(app, 'locked@rentflow.local', 'password123');
  expect(loggedIn).toEqual(expect.any(String));
});

it('creates owner staff only and rejects other roles or agencyId', async () => {
  await insertUser(app, {
    email: 'taken@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });

  for (const role of ['CLIENT', 'AGENCY', 'OWNER'] as const) {
    const rejected = await app.inject({
      method: 'POST',
      url: '/api/v1/owner/users',
      headers: bearer(ownerToken),
      payload: {
        fullName: 'Nope',
        email: `${role.toLowerCase()}@rentflow.local`,
        password: 'password123',
        role,
      },
    });
    expect(rejected.statusCode).toBe(403);
  }

  const withAgency = await app.inject({
    method: 'POST',
    url: '/api/v1/owner/users',
    headers: bearer(ownerToken),
    payload: {
      fullName: 'Nope',
      email: 'agency-staff@rentflow.local',
      password: 'password123',
      agencyId: randomUUID(),
    },
  });
  expect(withAgency.statusCode).toBe(403);

  const duplicate = await app.inject({
    method: 'POST',
    url: '/api/v1/owner/users',
    headers: bearer(ownerToken),
    payload: {
      fullName: 'Taken',
      email: 'taken@rentflow.local',
      password: 'password123',
    },
  });
  expect(duplicate.statusCode).toBe(400);
});

it('hides a suspended agency and still reads an active rental', async () => {
  const agencyId = await insertAgency(app, {
    name: 'Hold Rent',
    slug: 'hold-rent',
  });
  await insertUser(app, {
    email: 'hold-admin@rentflow.local',
    password: 'password123',
    role: 'AGENCY',
    agencyId,
  });
  const client = await insertUser(app, {
    email: 'hold-client@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  const clientToken = await login(
    app,
    'hold-client@rentflow.local',
    'password123',
  );
  const activeVehicle = await insertVehicle(agencyId, 'HOLD01', 'USD', 'RENTED');
  const openVehicle = await insertVehicle(agencyId, 'HOLD02', 'USD', 'AVAILABLE');
  const reservationId = randomUUID();
  await app.db.insert(reservations).values({
    id: reservationId,
    agencyId,
    userId: client.id,
    vehicleId: activeVehicle,
    startDate: '2030-06-01',
    endDate: '2030-06-03',
    totalCost: 9000,
    currency: 'USD',
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
  });

  const suspended = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/agencies/${agencyId}/suspend`,
    headers: bearer(ownerToken),
  });
  expect(suspended.statusCode).toBe(200);
  expect(suspended.json().status).toBe('SUSPENDED');

  const again = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/agencies/${agencyId}/suspend`,
    headers: bearer(ownerToken),
  });
  expect(again.statusCode).toBe(409);

  const catalog = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles/catalog',
  });
  expect(catalog.statusCode).toBe(200);
  expect(
    catalog
      .json()
      .items.some((item: { agencyId: string }) => item.agencyId === agencyId),
  ).toBe(false);

  const publicList = await app.inject({ method: 'GET', url: '/api/v1/agencies' });
  expect(
    publicList.json().some((item: { id: string }) => item.id === agencyId),
  ).toBe(false);

  const publicAgency = await app.inject({
    method: 'GET',
    url: '/api/v1/agencies/hold-rent',
  });
  expect(publicAgency.statusCode).toBe(404);

  const blocked = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: {
      vehicleId: openVehicle,
      startDate: '2030-07-01',
      endDate: '2030-07-03',
    },
  });
  expect(blocked.statusCode).toBe(409);
  expect(blocked.json().error.code).toBe('AGENCY_SUSPENDED');

  const active = await app.inject({
    method: 'GET',
    url: `/api/v1/reservations/${reservationId}`,
    headers: bearer(clientToken),
  });
  expect(active.statusCode).toBe(200);
  expect(active.json().status).toBe('ACTIVE');

  const restored = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/agencies/${agencyId}/restore`,
    headers: bearer(ownerToken),
  });
  expect(restored.statusCode).toBe(200);
  expect(restored.json().status).toBe('ACTIVE');
});

it('keeps DOP and USD apart and ignores pending or cancelled revenue', async () => {
  const agencyId = await insertAgency(app, {
    name: 'Cash Rent',
    slug: 'cash-rent',
  });
  const client = await insertUser(app, {
    email: 'cash-client@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  const dopVehicle = await insertVehicle(agencyId, 'CASH01', 'DOP', 'AVAILABLE');
  const usdVehicle = await insertVehicle(agencyId, 'CASH02', 'USD', 'AVAILABLE');
  const pendingVehicle = await insertVehicle(
    agencyId,
    'CASH03',
    'USD',
    'AVAILABLE',
  );
  const cancelledVehicle = await insertVehicle(
    agencyId,
    'CASH04',
    'DOP',
    'AVAILABLE',
  );
  const now = new Date().toISOString();
  const activeId = randomUUID();
  await app.db.insert(reservations).values([
    {
      id: activeId,
      agencyId,
      userId: client.id,
      vehicleId: dopVehicle,
      startDate: '2030-01-01',
      endDate: '2030-01-03',
      totalCost: 3000,
      currency: 'DOP',
      status: 'ACTIVE',
      createdAt: now,
    },
    {
      id: randomUUID(),
      agencyId,
      userId: client.id,
      vehicleId: usdVehicle,
      startDate: '2030-02-01',
      endDate: '2030-02-03',
      totalCost: 8000,
      currency: 'USD',
      status: 'COMPLETED',
      createdAt: now,
    },
    {
      id: randomUUID(),
      agencyId,
      userId: client.id,
      vehicleId: pendingVehicle,
      startDate: '2030-03-01',
      endDate: '2030-03-03',
      totalCost: 5000,
      currency: 'USD',
      status: 'PENDING',
      createdAt: now,
    },
    {
      id: randomUUID(),
      agencyId,
      userId: client.id,
      vehicleId: cancelledVehicle,
      startDate: '2030-04-01',
      endDate: '2030-04-03',
      totalCost: 7000,
      currency: 'DOP',
      status: 'CANCELLED',
      createdAt: now,
    },
  ]);
  await app.db.insert(contracts).values({
    id: randomUUID(),
    agencyId,
    reservationId: activeId,
    pdfUrl: '/api/v1/contracts/cash/pdf',
    signedAt: now,
  });

  const report = await app.inject({
    method: 'GET',
    url: '/api/v1/owner/report',
    headers: bearer(ownerToken),
  });
  expect(report.statusCode).toBe(200);
  expect(report.json().revenue).toEqual({ DOP: 3000, USD: 8000 });
  const month = now.slice(0, 7);
  const point = report
    .json()
    .monthlyRevenue.find((row: { month: string }) => row.month === month);
  expect(point).toMatchObject({ DOP: 3000, USD: 8000 });

  const listed = await app.inject({
    method: 'GET',
    url: '/api/v1/owner/agencies',
    headers: bearer(ownerToken),
  });
  const row = listed
    .json()
    .find((item: { id: string }) => item.id === agencyId);
  expect(row.revenue).toEqual({ DOP: 3000, USD: 8000 });
  expect(row.reservationsByStatus).toMatchObject({
    PENDING: 1,
    ACTIVE: 1,
    COMPLETED: 1,
    CANCELLED: 1,
  });
  expect(row.signedContractCount).toBe(1);
  expect(row.clientCount).toBe(1);
  expect(row.vehicleCount).toBe(4);

  const detail = await app.inject({
    method: 'GET',
    url: `/api/v1/owner/agencies/${agencyId}`,
    headers: bearer(ownerToken),
  });
  expect(detail.statusCode).toBe(200);
  expect(detail.json().revenue).toEqual({ DOP: 3000, USD: 8000 });
  expect(detail.json().reservationsByStatus.PENDING).toBe(1);

  const missing = await app.inject({
    method: 'GET',
    url: `/api/v1/owner/agencies/${randomUUID()}`,
    headers: bearer(ownerToken),
  });
  expect(missing.statusCode).toBe(404);

  const userDetail = await app.inject({
    method: 'GET',
    url: `/api/v1/owner/users/${client.id}`,
    headers: bearer(ownerToken),
  });
  expect(userDetail.statusCode).toBe(200);
  expect(userDetail.json().reservations).toHaveLength(4);
  expect(userDetail.json().documentUrl).toBeUndefined();
  expect(userDetail.body).not.toContain('license');
});

it('filters owner users by role and search', async () => {
  await insertUser(app, {
    email: 'find-me@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
    fullName: 'Findable Driver',
  });
  const byRole = await app.inject({
    method: 'GET',
    url: '/api/v1/owner/users?role=CLIENT',
    headers: bearer(ownerToken),
  });
  expect(byRole.statusCode).toBe(200);
  expect(
    byRole.json().every((row: { role: string }) => row.role === 'CLIENT'),
  ).toBe(true);

  const byQuery = await app.inject({
    method: 'GET',
    url: '/api/v1/owner/users?q=findable',
    headers: bearer(ownerToken),
  });
  expect(byQuery.json()).toHaveLength(1);
  expect(byQuery.json()[0].email).toBe('find-me@rentflow.local');

  const [stored] = await app.db
    .select()
    .from(users)
    .where(eq(users.email, 'find-me@rentflow.local'))
    .limit(1);
  expect(stored?.role).toBe('CLIENT');
});
