import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { admin, corolla, transit } from '@/test/fixtures.js';
import { installFetch } from '@/test/mock-api.js';
import { renderApp } from '@/test/render-app.js';

it('filters the fleet by search text and operational status', async () => {
  const calls = installFetch([
    { match: (url) => url.endsWith('/users/me'), body: admin },
    {
      match: (url) => url.includes('/api/v1/vehicles'),
      body: (url: string) =>
        url.includes('status=MAINTENANCE') ? [transit] : [corolla, transit],
    },
  ]);
  renderApp('/vehicles', 'admin-token');
  const user = userEvent.setup();

  expect(await screen.findByText('ABC123')).toBeInTheDocument();
  await user.type(screen.getByLabelText('Buscar en la flota'), 'toyota');
  expect(screen.getByText('ABC123')).toBeInTheDocument();
  expect(screen.queryByText('MAIN01')).not.toBeInTheDocument();

  await user.clear(screen.getByLabelText('Buscar en la flota'));
  await user.click(screen.getByRole('button', { name: 'Mantenimiento' }));

  await waitFor(() => {
    expect(calls.some((call) => call.url.includes('status=MAINTENANCE'))).toBe(
      true,
    );
  });
  expect(await screen.findByText('MAIN01')).toBeInTheDocument();
  expect(screen.queryByText('ABC123')).not.toBeInTheDocument();
});
