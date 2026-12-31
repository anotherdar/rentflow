import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { getAccessToken } from '@/lib/session.js';
import { admin, client, owner, ownerStaff, staff } from '@/test/fixtures.js';
import { installFetch } from '@/test/mock-api.js';
import { renderApp } from '@/test/render-app.js';

const emptyOffice = [
  { match: (url: string) => url.endsWith('/users/me'), body: admin },
  { match: (url: string) => url.includes('/vehicles'), body: [] },
  { match: (url: string) => url.includes('/reservations'), body: [] },
  { match: (url: string) => url.endsWith('/clients'), body: [] },
  { match: (url: string) => url.endsWith('/contracts'), body: [] },
];

const emptyOwnerReport = {
  agencies: { ACTIVE: 0, SUSPENDED: 0 },
  usersByRole: { OWNER: 1, CLIENT: 0, AGENCY: 0, STAFF: 0 },
  vehiclesByStatus: {
    AVAILABLE: 0,
    RENTED: 0,
    INSPECTION: 0,
    CLEANING: 0,
    MAINTENANCE: 0,
  },
  reservationsByStatus: {
    PENDING: 0,
    APPROVED: 0,
    ACTIVE: 0,
    COMPLETED: 0,
    CANCELLED: 0,
  },
  signedContractCount: 0,
  revenue: { DOP: 0, USD: 0 },
  monthlyRevenue: [],
};

function emptyOwner(user: typeof owner) {
  return [
    { match: (url: string) => url.endsWith('/users/me'), body: user },
    { match: (url: string) => url.endsWith('/owner/report'), body: emptyOwnerReport },
    { match: (url: string) => url.endsWith('/owner/agencies'), body: [] },
  ];
}

it('sends unauthenticated visitors to login', async () => {
  renderApp('/vehicles');

  expect(
    await screen.findByRole('heading', { name: 'RentFlow' }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole('heading', { name: 'Flota' }),
  ).not.toBeInTheDocument();
});

it('blocks a client session after login', async () => {
  installFetch([
    {
      method: 'POST',
      match: (url) => url.endsWith('/auth/login'),
      body: { accessToken: 'client-token', user: client },
    },
    { match: (url: string) => url.endsWith('/users/me'), body: client },
  ]);
  renderApp('/login');
  const user = userEvent.setup();
  expect(
    await screen.findByRole('heading', { name: 'RentFlow' }),
  ).toBeInTheDocument();

  await user.type(screen.getByLabelText('Correo'), 'jordan@rentflow.local');
  await user.type(screen.getByLabelText('Contraseña'), 'password123');
  await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

  expect(
    await screen.findByRole('heading', { name: 'Usa la app' }),
  ).toBeInTheDocument();
  expect(
    screen.getByText(
      'Las reservas de cliente se hacen en la app. Esta oficina es para el personal de la agencia.',
    ),
  ).toBeInTheDocument();
  expect(getAccessToken()).toBe('client-token');
  expect(
    screen.queryByRole('heading', { name: 'Operaciones' }),
  ).not.toBeInTheDocument();
});

it('keeps a stored client token on the blocked screen', async () => {
  installFetch([
    { match: (url: string) => url.endsWith('/users/me'), body: client },
  ]);
  renderApp('/dashboard', 'client-token');

  expect(
    await screen.findByRole('heading', { name: 'Usa la app' }),
  ).toBeInTheDocument();
  expect(getAccessToken()).toBe('client-token');
  expect(
    screen.queryByRole('heading', { name: 'Operaciones' }),
  ).not.toBeInTheDocument();
});

it('signs an agency principal in and opens the dashboard', async () => {
  installFetch([
    {
      method: 'POST',
      match: (url) => url.endsWith('/auth/login'),
      body: { accessToken: 'admin-token', user: admin },
    },
    ...emptyOffice,
  ]);
  renderApp('/login');
  const user = userEvent.setup();
  expect(
    await screen.findByRole('heading', { name: 'RentFlow' }),
  ).toBeInTheDocument();

  await user.type(screen.getByLabelText('Correo'), 'admin@rentflow.local');
  await user.type(screen.getByLabelText('Contraseña'), 'Admin123!');
  await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

  expect(
    await screen.findByRole('heading', { name: 'Operaciones' }),
  ).toBeInTheDocument();
  expect(getAccessToken()).toBe('admin-token');
});

it('signs an owner in and opens the owner panel', async () => {
  installFetch([
    {
      method: 'POST',
      match: (url) => url.endsWith('/auth/login'),
      body: { accessToken: 'owner-token', user: owner },
    },
    ...emptyOwner(owner),
  ]);
  renderApp('/login');
  const user = userEvent.setup();
  expect(
    await screen.findByRole('heading', { name: 'RentFlow' }),
  ).toBeInTheDocument();

  await user.type(screen.getByLabelText('Correo'), 'owner@rentflow.local');
  await user.type(screen.getByLabelText('Contraseña'), 'Owner123!');
  await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

  expect(
    await screen.findByRole('heading', { name: 'Plataforma' }),
  ).toBeInTheDocument();
  expect(getAccessToken()).toBe('owner-token');
  expect(
    screen.queryByRole('heading', { name: 'Operaciones' }),
  ).not.toBeInTheDocument();
});

it('lets owner staff open the owner panel', async () => {
  installFetch(emptyOwner(ownerStaff));
  renderApp('/owner', 'owner-staff-token');

  expect(
    await screen.findByRole('heading', { name: 'Plataforma' }),
  ).toBeInTheDocument();
});

it('sends owner staff from the agency office to the owner panel', async () => {
  installFetch(emptyOwner(ownerStaff));
  renderApp('/dashboard', 'owner-staff-token');

  expect(
    await screen.findByRole('heading', { name: 'Plataforma' }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole('heading', { name: 'Operaciones' }),
  ).not.toBeInTheDocument();
});

it('blocks agency staff from the owner panel', async () => {
  installFetch([
    { match: (url: string) => url.endsWith('/users/me'), body: admin },
  ]);
  renderApp('/owner', 'admin-token');

  expect(
    await screen.findByRole('heading', { name: 'Usa la oficina de la agencia' }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole('heading', { name: 'Plataforma' }),
  ).not.toBeInTheDocument();
});

it('lets staff open the office', async () => {
  installFetch([
    { match: (url: string) => url.endsWith('/users/me'), body: staff },
    { match: (url: string) => url.includes('/vehicles'), body: [] },
    { match: (url: string) => url.includes('/reservations'), body: [] },
    { match: (url: string) => url.endsWith('/clients'), body: [] },
    { match: (url: string) => url.endsWith('/contracts'), body: [] },
  ]);
  renderApp('/dashboard', 'staff-token');

  expect(
    await screen.findByRole('heading', { name: 'Operaciones' }),
  ).toBeInTheDocument();
});

it('registers an agency and opens the dashboard', async () => {
  installFetch([
    {
      method: 'POST',
      match: (url) => url.endsWith('/auth/register-agency'),
      body: { accessToken: 'agency-token', user: admin },
    },
    ...emptyOffice,
  ]);
  renderApp('/register');
  const user = userEvent.setup();
  expect(
    await screen.findByRole('heading', { name: 'Registrar agencia' }),
  ).toBeInTheDocument();

  await user.type(screen.getByLabelText('Nombre de la agencia'), 'Acme Rentals');
  await user.type(screen.getByLabelText('Teléfono'), '809-555-0140');
  await user.type(
    screen.getByLabelText('Correo de contacto'),
    'hello@acmerentals.local',
  );
  await user.type(screen.getByLabelText('Dirección'), 'Av. Winston Churchill 12');
  await user.type(screen.getByLabelText('Ciudad'), 'Santo Domingo');
  await user.type(screen.getByLabelText('Horario'), 'Lun–Sáb 8:00–18:00');
  await user.type(screen.getByLabelText('Nombre del titular'), 'Elena Vance');
  await user.type(
    screen.getByLabelText('Correo de acceso'),
    'admin@rentflow.local',
  );
  await user.type(screen.getByLabelText('Contraseña'), 'Admin123!');
  await user.click(
    screen.getByRole('checkbox', {
      name: 'Acepto el aviso de privacidad y los términos de uso.',
    }),
  );
  await user.click(screen.getByRole('button', { name: 'Crear agencia' }));

  expect(
    await screen.findByRole('heading', { name: 'Operaciones' }),
  ).toBeInTheDocument();
  expect(getAccessToken()).toBe('agency-token');
});

it('clears an expired session and returns to login', async () => {
  installFetch([
    {
      match: (url) => url.endsWith('/users/me'),
      status: 401,
      body: {
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
      },
    },
  ]);
  renderApp('/dashboard', 'stale-token');

  expect(
    await screen.findByText('Tu sesión expiró. Vuelve a iniciar sesión.'),
  ).toBeInTheDocument();
  expect(getAccessToken()).toBeNull();
});
