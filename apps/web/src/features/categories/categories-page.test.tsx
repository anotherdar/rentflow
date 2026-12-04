import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { admin } from '@/test/fixtures.js';
import { installFetch } from '@/test/mock-api.js';
import { renderApp } from '@/test/render-app.js';

const sedan = {
  id: 'cat-sedan',
  name: 'Sedan',
  description: 'City cars',
  status: 'ACTIVE',
  vehicleCount: 2,
  createdAt: '2026-01-01T00:00:00.000Z',
};

const pickup = {
  id: 'cat-pickup',
  name: 'Pickup',
  description: 'Open-bed haulers',
  status: 'INACTIVE',
  vehicleCount: 0,
  createdAt: '2026-01-02T00:00:00.000Z',
};

it('searches categories and deletes only an unused one', async () => {
  const calls = installFetch([
    { match: (url) => url.endsWith('/users/me'), body: admin },
    {
      match: (url) => url.endsWith('/vehicle-categories'),
      body: [sedan, pickup],
    },
    {
      method: 'DELETE',
      match: (url) => url.endsWith('/vehicle-categories/cat-pickup'),
      status: 204,
    },
  ]);
  renderApp('/categories', 'admin-token');
  const user = userEvent.setup();

  expect(await screen.findByText('Sedan')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Eliminar Sedan' })).toBeNull();
  expect(
    screen.getByRole('button', { name: 'Eliminar Pickup' }),
  ).toBeInTheDocument();

  await user.type(screen.getByLabelText('Buscar categorías'), 'city');
  expect(screen.getByText('Sedan')).toBeInTheDocument();
  expect(screen.queryByText('Pickup')).not.toBeInTheDocument();

  await user.clear(screen.getByLabelText('Buscar categorías'));
  await user.click(screen.getByRole('button', { name: 'Eliminar Pickup' }));
  await user.click(screen.getByRole('button', { name: 'Eliminar categoría' }));
  await waitFor(() => {
    expect(
      calls.some(
        (call) =>
          call.init?.method === 'DELETE' &&
          call.url.endsWith('/vehicle-categories/cat-pickup'),
      ),
    ).toBe(true);
  });
});

it('creates a category from the drawer', async () => {
  const calls = installFetch([
    { match: (url) => url.endsWith('/users/me'), body: admin },
    { match: (url) => url.endsWith('/vehicle-categories'), body: [] },
    {
      method: 'POST',
      match: (url) => url.endsWith('/vehicle-categories'),
      status: 201,
      body: {
        id: 'cat-new',
        name: 'Van',
        description: 'Passenger vans',
        status: 'ACTIVE',
        vehicleCount: 0,
        createdAt: '2026-01-03T00:00:00.000Z',
      },
    },
  ]);
  renderApp('/categories', 'admin-token');
  const user = userEvent.setup();

  expect(await screen.findByText('No hay categorías')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Nueva categoría' }));
  await user.type(screen.getByLabelText('Nombre'), 'Van');
  await user.type(screen.getByLabelText('Descripción breve'), 'Passenger vans');
  await user.click(screen.getByRole('button', { name: 'Guardar' }));

  await waitFor(() =>
    expect(calls.some((call) => call.init?.method === 'POST')).toBe(true),
  );
  const post = calls.find((call) => call.init?.method === 'POST');
  expect(JSON.parse(String(post?.init?.body))).toMatchObject({
    name: 'Van',
    description: 'Passenger vans',
    status: 'ACTIVE',
  });
});
