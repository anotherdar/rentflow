import { QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createQueryClient } from '@rentflow/client';
import { beforeEach, expect, it, vi } from 'vitest';
import { createAppRouter } from '@/app/router.js';
import { clearSession, setAccessToken } from '@/lib/session.js';
import { admin } from '@/test/fixtures.js';
import { installFetch } from '@/test/mock-api.js';

vi.mock('@/features/dashboard/dashboard-page.js', () => ({
  DashboardPage: () => {
    throw new Error('dashboard boom');
  },
}));

beforeEach(() => {
  clearSession();
});

it('shows recovery UI when a page throws', async () => {
  installFetch([
    { match: (url: string) => url.endsWith('/users/me'), body: admin },
    { match: (url: string) => url.includes('/vehicles'), body: [] },
    { match: (url: string) => url.includes('/reservations'), body: [] },
    { match: (url: string) => url.endsWith('/contracts'), body: [] },
  ]);
  setAccessToken('admin-token');

  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({
    queries: { retry: false },
    mutations: { retry: false },
  });
  const router = createAppRouter(
    createMemoryHistory({ initialEntries: ['/dashboard'] }),
  );

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  expect(
    await screen.findByRole('heading', {
      name: 'No pudimos cargar esta página',
    }),
  ).toBeInTheDocument();
  expect(
    screen.getByText('Problema de conexión temporal'),
  ).toBeInTheDocument();
  expect(screen.queryByText('Elena Vance')).not.toBeInTheDocument();

  await userEvent.click(
    screen.getByRole('button', { name: 'Intentar de nuevo' }),
  );

  expect(
    await screen.findByRole('heading', {
      name: 'No pudimos cargar esta página',
    }),
  ).toBeInTheDocument();
});
