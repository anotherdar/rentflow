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
    await screen.findByRole('heading', { name: 'RentFlow Back Office' }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole('heading', { name: 'Fleet Management' }),
  ).not.toBeInTheDocument();
});

it('rejects client accounts before storing a session', async () => {
  installFetch([
    {
      method: 'POST',
      match: (url) => url.endsWith('/auth/login'),
      body: { accessToken: 'client-token', user: client },
    },
  ]);
  renderApp('/login');
  const user = userEvent.setup();
  expect(
    await screen.findByRole('heading', { name: 'RentFlow Back Office' }),
  ).toBeInTheDocument();

  await user.type(screen.getByLabelText('Email'), 'jordan@rentflow.local');
  await user.type(screen.getByLabelText('Password'), 'password123');
  await user.click(
    screen.getByRole('button', { name: 'Sign In to Dashboard' }),
  );

  expect(
    await screen.findByText('This back office is for administrators only.'),
  ).toBeInTheDocument();
  expect(getAccessToken()).toBeNull();
  expect(
    screen.queryByRole('heading', { name: 'Operations Overview' }),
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
    await screen.findByRole('heading', { name: 'RentFlow Back Office' }),
  ).toBeInTheDocument();

  await user.type(screen.getByLabelText('Email'), 'admin@rentflow.local');
  await user.type(screen.getByLabelText('Password'), 'Admin123!');
  await user.click(
    screen.getByRole('button', { name: 'Sign In to Dashboard' }),
  );

  expect(
    await screen.findByRole('heading', { name: 'Operations Overview' }),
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
    await screen.findByText('Your session expired. Sign in again.'),
  ).toBeInTheDocument();
  expect(getAccessToken()).toBeNull();
});
