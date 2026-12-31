import { beforeEach, expect, it } from 'vitest';
import {
  bearer,
  grantFleet,
  insertAgency,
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

beforeEach(async () => {
  app = (await context.current()).app;
});

const signup = {
  name: 'Acme Rentals',
  phone: '809-555-0100',
  email: 'office@acme.local',
  address: 'Calle 1',
  city: 'Santo Domingo',
  hours: '8-18',
  fullName: 'Ada Agency',
  loginEmail: 'ada@acme.local',
  password: 'password123',
  privacyAccepted: true,
};

it('registers an agency principal and looks the agency up by slug', async () => {
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/register-agency',
    payload: signup,
  });
  expect(created.statusCode).toBe(201);
  expect(created.json().user).toMatchObject({
    email: 'ada@acme.local',
    role: 'AGENCY',
  });
  expect(created.json().user.agencyId).toEqual(expect.any(String));

  const listed = await app.inject({ method: 'GET', url: '/api/v1/agencies' });
  expect(listed.statusCode).toBe(200);
  expect(listed.json()).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ slug: 'acme-rentals', name: 'Acme Rentals' }),
    ]),
  );

  const profile = await app.inject({
    method: 'GET',
    url: '/api/v1/agencies/acme-rentals',
  });
  expect(profile.statusCode).toBe(200);
  expect(profile.json()).toMatchObject({
    slug: 'acme-rentals',
    city: 'Santo Domingo',
    hours: '8-18',
  });

  const duplicate = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/register-agency',
    payload: { ...signup, loginEmail: 'other@acme.local' },
  });
  expect(duplicate.statusCode).toBe(400);
});

it('isolates office rows and hides clients who never rented here', async () => {
  const first = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/register-agency',
    payload: signup,
  });
  const second = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/register-agency',
    payload: {
      ...signup,
      name: 'Norte Rentals',
      email: 'office@norte.local',
      loginEmail: 'norte@norte.local',
    },
  });
  const firstToken = first.json().accessToken as string;
  const secondToken = second.json().accessToken as string;
  const firstAgencyId = first.json().user.agencyId as string;
  const secondAgencyId = second.json().user.agencyId as string;
  await grantFleet(app, firstAgencyId);

  const firstCategory = await insertCategory(app, {
    agencyId: firstAgencyId,
    name: 'Sedan',
  });
  const secondCategory = await insertCategory(app, {
    agencyId: secondAgencyId,
    name: 'Sedan',
  });

  const firstCar = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(firstToken),
    payload: {
      licensePlate: 'AAA111',
      brand: 'Toyota',
      model: 'Corolla',
      year: 2024,
      dailyRate: 4500,
      currency: 'USD',
      categoryId: firstCategory,
    },
  });
  const secondCar = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(secondToken),
    payload: {
      licensePlate: 'AAA111',
      brand: 'Honda',
      model: 'Civic',
      year: 2023,
      dailyRate: 4000,
      currency: 'USD',
      categoryId: secondCategory,
    },
  });
  expect(firstCar.statusCode).toBe(201);
  expect(secondCar.statusCode).toBe(201);

  const stolen = await app.inject({
    method: 'GET',
    url: `/api/v1/vehicles/${firstCar.json().id}`,
    headers: bearer(secondToken),
  });
  expect(stolen.statusCode).toBe(404);

  const catalog = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles/catalog?category=Sedan',
  });
  expect(catalog.json().items.length).toBeGreaterThanOrEqual(2);
  expect(catalog.json().items[0].agencyName).toEqual(expect.any(String));

  await insertUser(app, {
    email: 'client@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  const clientToken = await login(app, 'client@rentflow.local', 'password123');
  const hidden = await app.inject({
    method: 'GET',
    url: '/api/v1/clients',
    headers: bearer(firstToken),
  });
  expect(hidden.json()).toEqual([]);

  const booked = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: {
      vehicleId: firstCar.json().id,
      startDate: '2031-06-01',
      endDate: '2031-06-03',
    },
  });
  expect(booked.statusCode).toBe(201);

  const visible = await app.inject({
    method: 'GET',
    url: '/api/v1/clients',
    headers: bearer(firstToken),
  });
  expect(visible.json()).toHaveLength(1);

  const otherOffice = await app.inject({
    method: 'GET',
    url: `/api/v1/users/${visible.json()[0].id}`,
    headers: bearer(secondToken),
  });
  expect(otherOffice.statusCode).toBe(404);

  const clientWrite = await app.inject({
    method: 'PATCH',
    url: `/api/v1/users/${visible.json()[0].id}`,
    headers: bearer(firstToken),
    payload: { fullName: 'Nope' },
  });
  expect(clientWrite.statusCode).toBe(404);

  const staffClient = await app.inject({
    method: 'POST',
    url: '/api/v1/users',
    headers: bearer(firstToken),
    payload: {
      fullName: 'Bad',
      email: 'bad@acme.local',
      password: 'password123',
      role: 'CLIENT',
    },
  });
  expect(staffClient.statusCode).toBe(403);

  const staffAgency = await app.inject({
    method: 'POST',
    url: '/api/v1/users',
    headers: bearer(firstToken),
    payload: {
      fullName: 'Bad',
      email: 'boss@acme.local',
      password: 'password123',
      role: 'AGENCY',
    },
  });
  expect(staffAgency.statusCode).toBe(403);

  const staff = await app.inject({
    method: 'POST',
    url: '/api/v1/users',
    headers: bearer(firstToken),
    payload: {
      fullName: 'Sam Staff',
      email: 'sam@acme.local',
      password: 'password123',
    },
  });
  expect(staff.statusCode).toBe(201);
  const staffToken = await login(app, 'sam@acme.local', 'password123');
  const office = await app.inject({
    method: 'GET',
    url: '/api/v1/vehicles',
    headers: bearer(staffToken),
  });
  expect(office.statusCode).toBe(200);
  expect(office.json()).toHaveLength(1);
});

it('uploads a logo and serves it by slug', async () => {
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/register-agency',
    payload: signup,
  });
  const token = created.json().accessToken as string;
  const form = multipart([
    { name: 'logo', value: tinyPng, filename: 'logo.png', mime: 'image/png' },
  ]);
  const uploaded = await app.inject({
    method: 'POST',
    url: '/api/v1/agencies/me/logo',
    headers: { ...bearer(token), ...form.headers },
    payload: form.payload,
  });
  expect(uploaded.statusCode).toBe(200);
  expect(uploaded.json().logoUrl).toBe('/api/v1/agencies/acme-rentals/logo');

  const logo = await app.inject({
    method: 'GET',
    url: '/api/v1/agencies/acme-rentals/logo',
  });
  expect(logo.statusCode).toBe(200);
});

it('lets one client book two agencies and keeps terms per agency', async () => {
  const firstId = await insertAgency(app, {
    name: 'First Co',
    slug: 'first-co',
  });
  const secondId = await insertAgency(app, {
    name: 'Second Co',
    slug: 'second-co',
  });
  await insertUser(app, {
    email: 'one@first.local',
    password: 'password123',
    role: 'AGENCY',
    agencyId: firstId,
  });
  await insertUser(app, {
    email: 'two@second.local',
    password: 'password123',
    role: 'AGENCY',
    agencyId: secondId,
  });
  await insertUser(app, {
    email: 'client@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  const firstToken = await login(app, 'one@first.local', 'password123');
  const secondToken = await login(app, 'two@second.local', 'password123');
  const clientToken = await login(app, 'client@rentflow.local', 'password123');
  const firstCategory = await insertCategory(app, { agencyId: firstId });
  const secondCategory = await insertCategory(app, { agencyId: secondId });
  const firstCar = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(firstToken),
    payload: {
      licensePlate: 'ONE111',
      brand: 'Toyota',
      model: 'Corolla',
      year: 2024,
      dailyRate: 4500,
      currency: 'USD',
      categoryId: firstCategory,
    },
  });
  const secondCar = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(secondToken),
    payload: {
      licensePlate: 'TWO222',
      brand: 'Honda',
      model: 'Civic',
      year: 2023,
      dailyRate: 4000,
      currency: 'USD',
      categoryId: secondCategory,
    },
  });
  expect(
    (
      await app.inject({
        method: 'POST',
        url: '/api/v1/reservations',
        headers: bearer(clientToken),
        payload: {
          vehicleId: firstCar.json().id,
          startDate: '2031-07-01',
          endDate: '2031-07-03',
        },
      })
    ).statusCode,
  ).toBe(201);
  expect(
    (
      await app.inject({
        method: 'POST',
        url: '/api/v1/reservations',
        headers: bearer(clientToken),
        payload: {
          vehicleId: secondCar.json().id,
          startDate: '2031-07-01',
          endDate: '2031-07-03',
        },
      })
    ).statusCode,
  ).toBe(201);

  const firstClients = await app.inject({
    method: 'GET',
    url: '/api/v1/clients',
    headers: bearer(firstToken),
  });
  const secondClients = await app.inject({
    method: 'GET',
    url: '/api/v1/clients',
    headers: bearer(secondToken),
  });
  expect(firstClients.json()).toHaveLength(1);
  expect(secondClients.json()).toHaveLength(1);

  const firstHistory = await app.inject({
    method: 'GET',
    url: `/api/v1/reservations?userId=${firstClients.json()[0].id}`,
    headers: bearer(firstToken),
  });
  expect(firstHistory.json()).toHaveLength(1);

  await app.inject({
    method: 'PATCH',
    url: '/api/v1/rental-terms',
    headers: bearer(firstToken),
    payload: { body: 'First agency {{dates}}' },
  });
  const clientTerms = await app.inject({
    method: 'GET',
    url: `/api/v1/rental-terms?agencyId=${firstId}`,
    headers: bearer(clientToken),
  });
  expect(clientTerms.json().body).toBe('First agency {{dates}}');
});

it('keeps the profile license while another agency still has an open rental', async () => {
  const firstId = await insertAgency(app, {
    name: 'Hold First',
    slug: 'hold-first',
  });
  const secondId = await insertAgency(app, {
    name: 'Hold Second',
    slug: 'hold-second',
  });
  await insertUser(app, {
    email: 'hold-one@first.local',
    password: 'password123',
    role: 'AGENCY',
    agencyId: firstId,
  });
  await insertUser(app, {
    email: 'hold-two@second.local',
    password: 'password123',
    role: 'AGENCY',
    agencyId: secondId,
  });
  await insertUser(app, {
    email: 'client@rentflow.local',
    password: 'password123',
    role: 'CLIENT',
  });
  const firstToken = await login(app, 'hold-one@first.local', 'password123');
  const secondToken = await login(app, 'hold-two@second.local', 'password123');
  const clientToken = await login(app, 'client@rentflow.local', 'password123');
  const firstCategory = await insertCategory(app, { agencyId: firstId });
  const secondCategory = await insertCategory(app, { agencyId: secondId });
  const firstCar = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(firstToken),
    payload: {
      licensePlate: 'HOLD01',
      brand: 'Toyota',
      model: 'Corolla',
      year: 2024,
      dailyRate: 4500,
      currency: 'USD',
      categoryId: firstCategory,
    },
  });
  const secondCar = await app.inject({
    method: 'POST',
    url: '/api/v1/vehicles',
    headers: bearer(secondToken),
    payload: {
      licensePlate: 'HOLD02',
      brand: 'Honda',
      model: 'Civic',
      year: 2023,
      dailyRate: 4000,
      currency: 'USD',
      categoryId: secondCategory,
    },
  });
  const firstReservation = await app.inject({
    method: 'POST',
    url: '/api/v1/reservations',
    headers: bearer(clientToken),
    payload: {
      vehicleId: firstCar.json().id,
      startDate: '2031-08-01',
      endDate: '2031-08-03',
    },
  });
  expect(firstReservation.statusCode).toBe(201);
  expect(
    (
      await app.inject({
        method: 'POST',
        url: `/api/v1/reservations/${firstReservation.json().id}/approve`,
        headers: bearer(firstToken),
      })
    ).statusCode,
  ).toBe(200);
  const form = multipart([
    { name: 'reservationId', value: firstReservation.json().id },
    {
      name: 'driverLicense',
      value: tinyPng,
      filename: 'license.png',
      mime: 'image/png',
    },
    {
      name: 'signature',
      value: tinyPng,
      filename: 'signature.png',
      mime: 'image/png',
    },
  ]);
  const signed = await app.inject({
    method: 'POST',
    url: '/api/v1/contracts',
    headers: { ...bearer(clientToken), ...form.headers },
    payload: form.payload,
  });
  expect(signed.statusCode).toBe(201);
  expect(
    (
      await app.inject({
        method: 'POST',
        url: '/api/v1/reservations',
        headers: bearer(clientToken),
        payload: {
          vehicleId: secondCar.json().id,
          startDate: '2031-09-01',
          endDate: '2031-09-03',
        },
      })
    ).statusCode,
  ).toBe(201);
  expect(
    (
      await app.inject({
        method: 'PATCH',
        url: `/api/v1/reservations/${firstReservation.json().id}/status`,
        headers: bearer(firstToken),
        payload: { status: 'ACTIVE' },
      })
    ).statusCode,
  ).toBe(200);
  expect(
    (
      await app.inject({
        method: 'PATCH',
        url: `/api/v1/reservations/${firstReservation.json().id}/status`,
        headers: bearer(firstToken),
        payload: { status: 'COMPLETED' },
      })
    ).statusCode,
  ).toBe(200);
  expect(
    (
      await app.inject({
        method: 'PATCH',
        url: `/api/v1/vehicles/${firstCar.json().id}`,
        headers: bearer(firstToken),
        payload: { status: 'CLEANING' },
      })
    ).statusCode,
  ).toBe(200);

  const me = await app.inject({
    method: 'GET',
    url: '/api/v1/users/me',
    headers: bearer(clientToken),
  });
  expect(me.json().documentUrl).toBe(`/api/v1/users/${me.json().id}/document`);
});
