import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { admin, agency } from '@/test/fixtures.js';
import { installFetch } from '@/test/mock-api.js';
import { renderApp } from '@/test/render-app.js';

const settingsOffice = [
  { match: (url: string) => url.endsWith('/users/me'), body: admin },
  {
    match: (url: string) => url.endsWith('/rental-terms'),
    body: { body: 'Rental rules', updatedAt: '2026-01-01T00:00:00.000Z' },
  },
  { match: (url: string) => url.includes('/vehicles'), body: [] },
  { match: (url: string) => url.includes('/reservations'), body: [] },
  { match: (url: string) => url.endsWith('/clients'), body: [] },
  { match: (url: string) => url.endsWith('/contracts'), body: [] },
  { match: (url: string) => url.endsWith('/agencies/me'), body: agency },
];

it('renders terms with no token', async () => {
  renderApp('/terms');

  expect(
    await screen.findByRole('heading', { name: 'Términos de uso' }),
  ).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'RentFlow' })).toHaveAttribute(
    'href',
    '/',
  );
  expect(screen.getByRole('button', { name: 'Idioma' })).toBeInTheDocument();
});

it('renders privacy with no token', async () => {
  renderApp('/privacy');

  expect(
    await screen.findByRole('heading', { name: 'Aviso de privacidad' }),
  ).toBeInTheDocument();
});

it('shows the platform role and owner-input markers on terms', async () => {
  renderApp('/terms?embed=1&lang=en');

  expect(
    await screen.findByRole('heading', { name: 'What RentFlow is' }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'Responsibility' }),
  ).toBeInTheDocument();
  expect(
    screen.getByText(/OWNER INPUT REQUIRED: full legal company name/),
  ).toBeInTheDocument();
  expect(
    screen.queryByText(/RentFlow is only a medium/),
  ).not.toBeInTheDocument();
});

it('shows privacy roles, transfers, and owner-input markers', async () => {
  renderApp('/privacy?embed=1&lang=en');

  expect(
    await screen.findByRole('heading', { name: 'Who is responsible' }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'Where it is stored' }),
  ).toBeInTheDocument();
  expect(
    screen.getByText(/OWNER INPUT REQUIRED: Supabase project region/),
  ).toBeInTheDocument();
});

it('sends a signed-out logo click to login', async () => {
  renderApp('/terms');

  await userEvent.click(await screen.findByRole('link', { name: 'RentFlow' }));

  expect(
    await screen.findByRole('heading', { name: 'RentFlow' }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Iniciar sesión' }),
  ).toBeInTheDocument();
});

it('sends a signed-in logo click to the dashboard', async () => {
  installFetch(settingsOffice);
  renderApp('/terms', 'admin-token');

  await userEvent.click(await screen.findByRole('link', { name: 'RentFlow' }));

  expect(
    await screen.findByRole('heading', { name: 'Operaciones' }),
  ).toBeInTheDocument();
});

it('shows terms and privacy links on login', async () => {
  renderApp('/login');

  expect(
    await screen.findByRole('link', { name: 'Términos de uso' }),
  ).toHaveAttribute('href', '/terms');
  expect(
    screen.getByRole('link', { name: 'Aviso de privacidad' }),
  ).toHaveAttribute('href', '/privacy');
});

it('links terms and privacy from settings', async () => {
  installFetch(settingsOffice);
  renderApp('/profile', 'admin-token');

  expect(
    await screen.findByRole('link', { name: 'Términos de uso' }),
  ).toHaveAttribute('href', '/terms');
  expect(
    screen.getByRole('link', { name: 'Aviso de privacidad' }),
  ).toHaveAttribute('href', '/privacy');
});

it('hides the header and uses the requested language in embed', async () => {
  renderApp('/terms?embed=1&lang=en');

  expect(
    await screen.findByRole('heading', { name: 'Terms of use' }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole('link', { name: 'RentFlow' }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Language' }),
  ).not.toBeInTheDocument();
});
