import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { admin } from '@/test/fixtures.js';
import { installFetch } from '@/test/mock-api.js';
import { renderApp } from '@/test/render-app.js';

const office = [
  { match: (url: string) => url.endsWith('/users/me'), body: admin },
  { match: (url: string) => url.includes('/vehicles'), body: [] },
  { match: (url: string) => url.includes('/reservations'), body: [] },
  { match: (url: string) => url.endsWith('/clients'), body: [] },
  { match: (url: string) => url.endsWith('/contracts'), body: [] },
];

it('shows sign in when the route is missing and nobody is signed in', async () => {
  renderApp('/missing-page');

  expect(
    await screen.findByRole('heading', {
      name: 'Registro o página no encontrada',
    }),
  ).toBeInTheDocument();
  expect(screen.queryByText('Elena Vance')).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('link', { name: 'Iniciar sesión' }));

  expect(
    await screen.findByText(
      'Entra para gestionar la flota, las reservas y los contratos.',
    ),
  ).toBeInTheDocument();
});

it('keeps the shell and returns to the dashboard when office staff are signed in', async () => {
  installFetch(office);
  renderApp('/missing-page', 'admin-token');

  expect(
    await screen.findByRole('heading', {
      name: 'Registro o página no encontrada',
    }),
  ).toBeInTheDocument();
  expect(screen.getByText('Elena Vance')).toBeInTheDocument();

  await userEvent.click(screen.getByRole('link', { name: 'Volver al panel' }));

  expect(
    await screen.findByRole('heading', { name: 'Operaciones' }),
  ).toBeInTheDocument();
});
