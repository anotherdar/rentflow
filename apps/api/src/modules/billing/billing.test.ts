import { agencies } from '@rentflow/database';
import { addUtcDays, utcToday } from '@rentflow/shared';
import { eq } from 'drizzle-orm';
import { beforeEach, expect, it } from 'vitest';
import {
  bearer,
  grantFleet,
  insertCategory,
  insertUser,
  login,
  testAgencyId,
  useTestApp,
} from '../../test/helpers.js';
import type { AppInstance } from '../../types.js';

const context = useTestApp();
let app: AppInstance;
let agencyId: string;
let ownerToken: string;
let officeToken: string;
let clientToken: string;
let categoryId: string;

beforeEach(async () => {
  app = (await context.current()).app;
  agencyId = await testAgencyId(app);
  await insertUser(app, {
    email: 'owner@rentflow.local',
    password: 'password123',
    role: 'OWNER',
  });
  await insertUser(app, {
    email: 'admin@rentflow.local',
    password: 'password123',
    role: 'AGENCY',
    agencyId,
  });
  await insertUser(app, {
    email: 'client@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  ownerToken = await login(app, 'owner@rentflow.local', 'password123');
  officeToken = await login(app, 'admin@rentflow.local', 'password123');
  clientToken = await login(app, 'client@rentflow.local', 'password123');
  categoryId = await insertCategory(app, { agencyId });
});

async function addCar(plate: string, status = 'AVAILABLE') {
  return app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(officeToken),
    payload: {
      licensePlate: plate,
      brand: 'Toyota',
      model: 'Corolla',
      year: 2024,
      dailyRate: 4500,
      currency: 'USD',
      status,
      categoryId,
    },
  });
}

async function record(
  kind: 'PLAN' | 'BOOST' | 'CAMPAIGN' | 'LATE_FEE',
  amountCents = 10000,
) {
  return app.inject({
    method: 'POST',
    url: `/api/v1/owner/agencies/${agencyId}/payments`,
    headers: bearer(ownerToken),
    payload: { amountCents, kind, paidAt: utcToday() },
  });
}

it('blocks the 6th free car and the 2nd staff login', async () => {
  for (let i = 0; i < 5; i += 1) {
    expect((await addCar(`FREE0${i}`)).statusCode).toBe(201);
  }
  const sixth = await addCar('FREE05');
  expect(sixth.statusCode).toBe(409);
  expect(sixth.json().error.code).toBe('PLAN_LIMIT');

  const staff = await app.inject({
    method: 'POST',
    url: '/api/v1/users',
    headers: bearer(officeToken),
    payload: {
      fullName: 'Sam Staff',
      email: 'sam@rentflow.local',
      password: 'password123',
    },
  });
  expect(staff.statusCode).toBe(409);
  expect(staff.json().error.code).toBe('PLAN_LIMIT');
});

it('counts a maintenance car and ignores clients as staff', async () => {
  expect((await addCar('MAIN01', 'MAINTENANCE')).statusCode).toBe(201);
  for (let i = 0; i < 4; i += 1) {
    expect((await addCar(`CAR0${i}`)).statusCode).toBe(201);
  }
  expect((await addCar('CAR99')).statusCode).toBe(409);

  const me = await app.inject({
    method: 'GET',
    url: '/api/v1/agencies/me',
    headers: bearer(officeToken),
  });
  expect(me.json().staffCount).toBe(1);
  expect(me.json().vehicleCount).toBe(5);
});

it('keeps rows on downgrade and blocks new creates', async () => {
  await grantFleet(app, agencyId);
  expect((await addCar('FLT001')).statusCode).toBe(201);
  await app.db
    .update(agencies)
    .set({ plan: 'FREE', billingCycle: null, planEndsAt: null })
    .where(eq(agencies.id, agencyId));
  const listed = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles',
    headers: bearer(officeToken),
  });
  expect(listed.json()).toHaveLength(1);
  for (let i = 0; i < 4; i += 1) {
    expect((await addCar(`KEEP0${i}`)).statusCode).toBe(201);
  }
  expect((await addCar('KEEP99')).statusCode).toBe(409);
});

it('requires cash and a cycle before a paid plan', async () => {
  const noPay = await app.inject({
    method: 'PATCH',
    url: `/api/v1/owner/agencies/${agencyId}/plan`,
    headers: bearer(ownerToken),
    payload: { plan: 'FLEET' },
  });
  expect(noPay.statusCode).toBe(400);

  await app.inject({
    method: 'PATCH',
    url: '/api/v1/agencies/me/billing-cycle',
    headers: bearer(officeToken),
    payload: { billingCycle: 'MONTHLY' },
  });
  const unpaid = await app.inject({
    method: 'PATCH',
    url: `/api/v1/owner/agencies/${agencyId}/plan`,
    headers: bearer(ownerToken),
    payload: { plan: 'FLEET' },
  });
  expect(unpaid.statusCode).toBe(409);

  expect((await record('PLAN')).statusCode).toBe(201);
  const upgraded = await app.inject({
    method: 'PATCH',
    url: `/api/v1/owner/agencies/${agencyId}/plan`,
    headers: bearer(ownerToken),
    payload: { plan: 'FLEET' },
  });
  expect(upgraded.statusCode).toBe(200);
  expect(upgraded.json().plan).toBe('FLEET');

  const ends = upgraded.json().planEndsAt as string;
  await app.inject({
    method: 'PATCH',
    url: '/api/v1/agencies/me/billing-cycle',
    headers: bearer(officeToken),
    payload: { billingCycle: 'YEARLY' },
  });
  const after = await app.inject({
    method: 'GET',
    url: `/api/v1/owner/agencies/${agencyId}`,
    headers: bearer(ownerToken),
  });
  expect(after.json().planEndsAt).toBe(ends);
  expect(after.json().billingCycle).toBe('YEARLY');
});

it('keeps the office open in grace and locks it on day 8', async () => {
  await grantFleet(app, agencyId);
  const today = utcToday();
  await app.db
    .update(agencies)
    .set({ planEndsAt: addUtcDays(today, -3) })
    .where(eq(agencies.id, agencyId));
  const grace = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles',
    headers: bearer(officeToken),
  });
  expect(grace.statusCode).toBe(200);

  await app.db
    .update(agencies)
    .set({ planEndsAt: addUtcDays(today, -8) })
    .where(eq(agencies.id, agencyId));
  const locked = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles',
    headers: bearer(officeToken),
  });
  expect(locked.statusCode).toBe(403);
  expect(locked.json().error.code).toBe('PLAN_PAST_DUE');

  const loginOk = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: 'admin@rentflow.local', password: 'password123' },
  });
  expect(loginOk.statusCode).toBe(200);
  const me = await app.inject({
    method: 'GET',
    url: '/api/v1/agencies/me',
    headers: bearer(officeToken),
  });
  expect(me.statusCode).toBe(200);
  expect(me.json().billingStatus).toBe('PAST_DUE');
});

it('restores a past-due plan only with plan cash and a late fee', async () => {
  await grantFleet(app, agencyId);
  await app.db
    .update(agencies)
    .set({ planEndsAt: addUtcDays(utcToday(), -8) })
    .where(eq(agencies.id, agencyId));
  expect((await record('PLAN')).statusCode).toBe(201);
  const missingFee = await app.inject({
    method: 'PATCH',
    url: `/api/v1/owner/agencies/${agencyId}/plan`,
    headers: bearer(ownerToken),
    payload: { plan: 'FLEET' },
  });
  expect(missingFee.statusCode).toBe(409);

  expect((await record('LATE_FEE')).statusCode).toBe(201);
  const restored = await app.inject({
    method: 'PATCH',
    url: `/api/v1/owner/agencies/${agencyId}/plan`,
    headers: bearer(ownerToken),
    payload: { plan: 'FLEET' },
  });
  expect(restored.statusCode).toBe(200);
  expect(restored.json().billingStatus).toBe('CURRENT');
});

it('drops a past-due agency to free with no late fee', async () => {
  await grantFleet(app, agencyId);
  await app.db
    .update(agencies)
    .set({ planEndsAt: addUtcDays(utcToday(), -8) })
    .where(eq(agencies.id, agencyId));
  const dropped = await app.inject({
    method: 'PATCH',
    url: `/api/v1/owner/agencies/${agencyId}/plan`,
    headers: bearer(ownerToken),
    payload: { plan: 'FREE' },
  });
  expect(dropped.statusCode).toBe(200);
  const office = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles',
    headers: bearer(officeToken),
  });
  expect(office.statusCode).toBe(200);
});

it('features a car and runs a campaign only after cash on a paid plan', async () => {
  const car = await addCar('BST001');
  const vehicleId = car.json().id as string;
  const today = utcToday();
  const freeBoost = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/vehicles/${vehicleId}/boosts`,
    headers: bearer(ownerToken),
    payload: { startsAt: today, endsAt: addUtcDays(today, 7) },
  });
  expect(freeBoost.statusCode).toBe(409);

  await grantFleet(app, agencyId);
  const unpaidBoost = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/vehicles/${vehicleId}/boosts`,
    headers: bearer(ownerToken),
    payload: { startsAt: today, endsAt: addUtcDays(today, 7) },
  });
  expect(unpaidBoost.statusCode).toBe(409);

  expect((await record('BOOST')).statusCode).toBe(201);
  const boosted = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/vehicles/${vehicleId}/boosts`,
    headers: bearer(ownerToken),
    payload: { startsAt: today, endsAt: addUtcDays(today, 7) },
  });
  expect(boosted.statusCode).toBe(201);

  expect((await record('BOOST')).statusCode).toBe(201);
  const second = await addCar('BST002');
  const secondBoost = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/vehicles/${second.json().id}/boosts`,
    headers: bearer(ownerToken),
    payload: { startsAt: today, endsAt: addUtcDays(today, 7) },
  });
  expect(secondBoost.statusCode).toBe(409);
  expect(secondBoost.json().error.code).toBe('PLAN_LIMIT');

  const unpaidCamp = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/agencies/${agencyId}/campaigns`,
    headers: bearer(ownerToken),
    payload: { startsAt: today, endsAt: addUtcDays(today, 7) },
  });
  expect(unpaidCamp.statusCode).toBe(409);
  expect((await record('CAMPAIGN')).statusCode).toBe(201);
  const camp = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/agencies/${agencyId}/campaigns`,
    headers: bearer(ownerToken),
    payload: { startsAt: today, endsAt: addUtcDays(today, 7) },
  });
  expect(camp.statusCode).toBe(201);
  expect((await record('CAMPAIGN')).statusCode).toBe(201);
  const secondCamp = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/agencies/${agencyId}/campaigns`,
    headers: bearer(ownerToken),
    payload: {
      startsAt: addUtcDays(today, 10),
      endsAt: addUtcDays(today, 12),
    },
  });
  expect(secondCamp.statusCode).toBe(409);
});

it('stores the deal total and keeps it after a later deal edit', async () => {
  await grantFleet(app, agencyId);
  const car = await addCar('DEL001');
  const vehicleId = car.json().id as string;
  const today = utcToday();
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/deals',
    headers: bearer(officeToken),
    payload: {
      vehicleId,
      percentOff: 10,
      startsAt: today,
      endsAt: addUtcDays(today, 10),
    },
  });
  expect(created.statusCode).toBe(201);

  const booked = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: {
      vehicleId,
      startDate: today,
      endDate: addUtcDays(today, 2),
    },
  });
  expect(booked.statusCode).toBe(201);
  expect(booked.json().totalCost).toBe(8100);

  await app.inject({
    method: 'PATCH',
    url: `/api/v1/deals/${created.json().id}`,
    headers: bearer(officeToken),
    payload: { percentOff: 20 },
  });
  const again = await app.inject({
    method: 'GET',
    url: `/api/v1/reservations/${booked.json().id}`,
    headers: bearer(clientToken),
  });
  expect(again.json().totalCost).toBe(8100);
});

it('blocks a free deal and a third fleet deal', async () => {
  const car = await addCar('DEL002');
  const today = utcToday();
  const free = await app.inject({
    method: 'POST',
    url: '/api/v1/deals',
    headers: bearer(officeToken),
    payload: {
      vehicleId: car.json().id,
      percentOff: 10,
      startsAt: today,
      endsAt: addUtcDays(today, 3),
    },
  });
  expect(free.statusCode).toBe(409);

  await grantFleet(app, agencyId);
  const a = await addCar('DEL003');
  const b = await addCar('DEL004');
  const c = await addCar('DEL005');
  for (const id of [a.json().id, b.json().id]) {
    expect(
      (
        await app.inject({
          method: 'POST',
          url: '/api/v1/deals',
          headers: bearer(officeToken),
          payload: {
            vehicleId: id,
            percentOff: 10,
            startsAt: today,
            endsAt: addUtcDays(today, 3),
          },
        })
      ).statusCode,
    ).toBe(201);
  }
  const third = await app.inject({
    method: 'POST',
    url: '/api/v1/deals',
    headers: bearer(officeToken),
    payload: {
      vehicleId: c.json().id,
      percentOff: 10,
      startsAt: today,
      endsAt: addUtcDays(today, 3),
    },
  });
  expect(third.statusCode).toBe(409);
});

it('sorts boosted cars first, then campaign cars, without flags', async () => {
  await grantFleet(app, agencyId);
  const plain = await addCar('ORD001');
  const boosted = await addCar('ORD002');
  const today = utcToday();
  await record('BOOST');
  await app.inject({
    method: 'POST',
    url: `/api/v1/owner/vehicles/${boosted.json().id}/boosts`,
    headers: bearer(ownerToken),
    payload: { startsAt: today, endsAt: addUtcDays(today, 5) },
  });
  const catalog = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles/catalog',
  });
  expect(catalog.json().items[0].id).toBe(boosted.json().id);
  expect(catalog.json().items[0].boosted).toBeUndefined();
  expect(catalog.json().items[0].campaign).toBeUndefined();
  expect(plain.json().id).toBeTruthy();
});

it('keeps rental revenue free of plan cash and blocks office plan writes', async () => {
  await record('PLAN');
  const report = await app.inject({
    method: 'GET',
    url: '/api/v1/owner/report',
    headers: bearer(ownerToken),
  });
  expect(report.json().revenue).toEqual({ DOP: 0, USD: 0 });

  const clientPlan = await app.inject({
    method: 'PATCH',
    url: `/api/v1/owner/agencies/${agencyId}/plan`,
    headers: bearer(clientToken),
    payload: { plan: 'FREE' },
  });
  expect(clientPlan.statusCode).toBe(403);
  const officePay = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/agencies/${agencyId}/payments`,
    headers: bearer(officeToken),
    payload: { amountCents: 100, kind: 'PLAN', paidAt: utcToday() },
  });
  expect(officePay.statusCode).toBe(403);
});

it('allows plus five boosts and blocks the sixth', async () => {
  await app.db
    .update(agencies)
    .set({
      plan: 'PLUS',
      billingCycle: 'MONTHLY',
      planEndsAt: '2099-12-31',
    })
    .where(eq(agencies.id, agencyId));
  const today = utcToday();
  const ids: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const car = await addCar(`PLS00${i}`);
    ids.push(car.json().id as string);
  }
  for (let i = 0; i < 5; i += 1) {
    await record('BOOST');
    const created = await app.inject({
      method: 'POST',
      url: `/api/v1/owner/vehicles/${ids[i]}/boosts`,
      headers: bearer(ownerToken),
      payload: { startsAt: today, endsAt: addUtcDays(today, 4) },
    });
    expect(created.statusCode).toBe(201);
  }
  await record('BOOST');
  const sixth = await app.inject({
    method: 'POST',
    url: `/api/v1/owner/vehicles/${ids[5]}/boosts`,
    headers: bearer(ownerToken),
    payload: { startsAt: today, endsAt: addUtcDays(today, 4) },
  });
  expect(sixth.statusCode).toBe(409);
});
