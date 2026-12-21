import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { getAccessToken } from '@/lib/session.js';
import { admin, client } from '@/test/fixtures.js';
import { installFetch } from '@/test/mock-api.js';
import { renderApp } from '@/test/render-app.js';

const emptyOffice = [
  { match: (url: string) => url.endsWith('/users/me'), body: admin },
  { match: (url: string) => url.includes('/vehicles'), body: [] },
  { match: (url: string) => url.includes('/reservations'), body: [] },
  { match: (url: string) => url.endsWith('/users'), body: [admin] },
  { match: (url: string) => url.endsWith('/contracts'), body: [] },
];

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
      'Las reservas de cliente se hacen en la app. Esta administración es para administradores.',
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

it('signs an administrator in and opens the dashboard', async () => {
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
