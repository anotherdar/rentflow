import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { admin, officeAgency, staff } from '@/test/fixtures.js';
import { installFetch } from '@/test/mock-api.js';
import { renderApp } from '@/test/render-app.js';

const freeOffice = {
  ...officeAgency,
  plan: 'FREE' as const,
  billingCycle: null,
  planEndsAt: null,
  vehicleCount: 1,
  vehicleCap: 5,
  staffCount: 1,
  staffCap: 1,
  boostCount: 0,
  boostCap: 0,
  dealCount: 0,
  dealCap: 0,
  campaignCount: 0,
  campaignCap: 0,
};

it('opens public plans with no token', async () => {
  renderApp('/plans');

  expect(
    await screen.findByRole('heading', { name: 'Planes para agencias' }),
  ).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Free' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Fleet' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Plus' })).toBeInTheDocument();
});

it('opens the staff upgrade dialog on Free and does not create a user', async () => {
  const calls = installFetch([
    { match: (url) => url.endsWith('/users/me'), body: admin },
    { match: (url) => url.endsWith('/agencies/me'), body: freeOffice },
    { match: (url) => url.endsWith('/api/v1/users'), body: [admin] },
  ]);
  renderApp('/users', 'admin-token');
  const user = userEvent.setup();

  expect(await screen.findByText('Elena Vance')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Nuevo usuario' }));

  expect(
    await screen.findByText('Pasa a Fleet para agregar accesos de personal.'),
  ).toBeInTheDocument();
  expect(calls.some((call) => call.init?.method === 'POST')).toBe(false);
});

it('creates staff after the plan allows it', async () => {
  const calls = installFetch([
    { match: (url) => url.endsWith('/users/me'), body: admin },
    { match: (url) => url.endsWith('/api/v1/users'), body: [admin, staff] },
    {
      method: 'POST',
      match: (url) => url.endsWith('/api/v1/users'),
      status: 201,
      body: staff,
    },
  ]);
  renderApp('/users', 'admin-token');
  const user = userEvent.setup();

  expect(await screen.findByText('Alex Mercer')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Nuevo usuario' }));
  await user.type(screen.getByLabelText('Nombre'), 'Maya Lin');
  await user.type(screen.getByLabelText('Correo'), 'maya@rentflow.local');
  await user.type(screen.getByLabelText('Contraseña temporal'), 'temporary1');
  await user.click(screen.getByRole('button', { name: 'Guardar usuario' }));

  expect(calls.some((call) => call.init?.method === 'POST')).toBe(true);
});

it('lands a past-due office on the paywall', async () => {
  installFetch([
    { match: (url) => url.endsWith('/users/me'), body: admin },
    {
      match: (url) => url.endsWith('/agencies/me'),
      body: { ...officeAgency, billingStatus: 'PAST_DUE' },
    },
    { match: (url) => url.includes('/vehicles'), body: [] },
  ]);
  renderApp('/vehicles', 'admin-token');

  expect(
    await screen.findByRole('heading', { name: 'Pago del plan vencido' }),
  ).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Flota' })).not.toBeInTheDocument();
});
