import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import type { PublicUser } from '@rentflow/shared';
import { admin, client } from '@/test/fixtures.js';
import { installFetch } from '@/test/mock-api.js';
import { renderApp } from '@/test/render-app.js';

const verified: PublicUser = {
  ...client,
  id: 'client-2',
  fullName: 'Alex Mercer',
  email: 'alex@rentflow.local',
  phone: '4155550194',
  documentUrl: '/api/v1/users/client-2/document',
  createdAt: '2026-11-18T00:00:00.000Z',
};

it('filters users and creates one', async () => {
  const calls = installFetch([
    { match: (url) => url.endsWith('/users/me'), body: admin },
    {
      match: (url) => url.endsWith('/api/v1/users'),
      body: [admin, client, verified],
    },
    {
      method: 'POST',
      match: (url) => url.endsWith('/api/v1/users'),
      status: 201,
      body: verified,
    },
  ]);
  renderApp('/users', 'admin-token');
  const user = userEvent.setup();

  expect(await screen.findByText('Alex Mercer')).toBeInTheDocument();
  expect(screen.getByText('Verified')).toBeInTheDocument();
  expect(screen.getByText('Missing')).toBeInTheDocument();
  expect(screen.getAllByText('N/A').length).toBeGreaterThan(0);

  await user.click(screen.getByRole('button', { name: 'Admins' }));
  expect(screen.queryByText('Alex Mercer')).not.toBeInTheDocument();
  expect(screen.queryByText('Jordan Cole')).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'All' }));
  await user.type(screen.getByLabelText('Search users'), 'alex');
  expect(screen.getByText('Alex Mercer')).toBeInTheDocument();
  expect(screen.queryByText('Jordan Cole')).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'New User' }));
  await user.type(screen.getByLabelText('Full Name'), 'Maya Lin');
  await user.type(
    screen.getByLabelText('Email Address'),
    'maya@rentflow.local',
  );
  await user.type(screen.getByLabelText('Temporary Password'), 'temporary1');
  await user.click(screen.getByRole('button', { name: 'Save User' }));

  await waitFor(() => {
    const post = calls.find((call) => call.init?.method === 'POST');
    expect(post).toBeTruthy();
    expect(JSON.parse(String(post?.init?.body))).toMatchObject({
      fullName: 'Maya Lin',
      email: 'maya@rentflow.local',
      role: 'CLIENT',
      password: 'temporary1',
    });
  });
});

it('deletes a user after confirmation', async () => {
  const calls = installFetch([
    { match: (url) => url.endsWith('/users/me'), body: admin },
    {
      match: (url) => url.endsWith('/api/v1/users'),
      body: [admin, client],
    },
    {
      method: 'DELETE',
      match: (url) => url.includes('/api/v1/users/'),
      status: 204,
    },
  ]);
  renderApp('/users', 'admin-token');
  const user = userEvent.setup();

  expect(await screen.findByText('Jordan Cole')).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Delete Elena Vance' }),
  ).toBeDisabled();

  await user.click(screen.getByRole('button', { name: 'Delete Jordan Cole' }));
  await user.click(screen.getByRole('button', { name: 'Delete user' }));

  await waitFor(() => {
    expect(
      calls.some(
        (call) =>
          call.init?.method === 'DELETE' &&
          call.url.endsWith('/api/v1/users/client-1'),
      ),
    ).toBe(true);
  });
});
