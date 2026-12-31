import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { admin, staff } from '@/test/fixtures.js';
import { installFetch } from '@/test/mock-api.js';
import { renderApp } from '@/test/render-app.js';

it('filters users and creates one', async () => {
  const calls = installFetch([
    { match: (url) => url.endsWith('/users/me'), body: admin },
    {
      match: (url) => url.endsWith('/api/v1/users'),
      body: [admin, staff],
    },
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
  expect(screen.getAllByText('N/D').length).toBeGreaterThan(0);

  await user.click(screen.getByRole('button', { name: 'Agencia' }));
  expect(screen.queryByText('Alex Mercer')).not.toBeInTheDocument();
  expect(screen.getByText('admin@rentflow.local')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Todos' }));
  await user.type(screen.getByLabelText('Buscar usuarios'), 'alex');
  expect(screen.getByText('Alex Mercer')).toBeInTheDocument();
  expect(screen.queryByText('admin@rentflow.local')).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Nuevo usuario' }));
  await user.type(screen.getByLabelText('Nombre'), 'Maya Lin');
  await user.type(screen.getByLabelText('Correo'), 'maya@rentflow.local');
  await user.type(screen.getByLabelText('Contraseña temporal'), 'temporary1');
  await user.click(screen.getByRole('button', { name: 'Guardar usuario' }));

  await waitFor(() => {
    const post = calls.find((call) => call.init?.method === 'POST');
    expect(post).toBeTruthy();
    expect(JSON.parse(String(post?.init?.body))).toMatchObject({
      fullName: 'Maya Lin',
      email: 'maya@rentflow.local',
      role: 'STAFF',
      password: 'temporary1',
    });
  });
});

it('deletes a user after confirmation', async () => {
  const calls = installFetch([
    { match: (url) => url.endsWith('/users/me'), body: admin },
    {
      match: (url) => url.endsWith('/api/v1/users'),
      body: [admin, staff],
    },
    {
      method: 'DELETE',
      match: (url) => url.includes('/api/v1/users/'),
      status: 204,
    },
  ]);
  renderApp('/users', 'admin-token');
  const user = userEvent.setup();

  expect(await screen.findByText('Alex Mercer')).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Eliminar Elena Vance' }),
  ).toBeDisabled();

  await user.click(
    screen.getByRole('button', { name: 'Eliminar Alex Mercer' }),
  );
  await user.click(screen.getByRole('button', { name: 'Eliminar usuario' }));

  await waitFor(() => {
    expect(
      calls.some(
        (call) =>
          call.init?.method === 'DELETE' &&
          call.url.endsWith('/api/v1/users/staff-1'),
      ),
    ).toBe(true);
  });
});
