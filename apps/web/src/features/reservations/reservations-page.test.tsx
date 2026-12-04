import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { admin, client, pendingReservation } from '@/test/fixtures.js';
import { installFetch } from '@/test/mock-api.js';
import { renderApp } from '@/test/render-app.js';

it('approves and rejects pending reservations', async () => {
  const calls = installFetch([
    { match: (url) => url.endsWith('/users/me'), body: admin },
    { match: (url) => url.endsWith('/users'), body: [admin, client] },
    { match: (url) => url.endsWith('/contracts'), body: [] },
    {
      match: (url) => url.includes('/api/v1/reservations'),
      body: (url: string) =>
        url.includes('status=APPROVED') ? [] : [pendingReservation],
    },
    {
      method: 'POST',
      match: (url) => url.endsWith('/approve'),
      body: { ...pendingReservation, status: 'APPROVED' },
    },
    {
      method: 'POST',
      match: (url) => url.endsWith('/reject'),
      body: { ...pendingReservation, status: 'CANCELLED' },
    },
  ]);
  renderApp('/reservations', 'admin-token');
  const user = userEvent.setup();

  expect(await screen.findByText('Jordan Cole')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Aprobar' }));
  await user.click(screen.getByRole('button', { name: 'Aprobar reserva' }));
  await waitFor(() => {
    expect(calls.some((call) => call.url.endsWith('/approve'))).toBe(true);
  });

  await user.click(screen.getByRole('button', { name: 'Rechazar' }));
  await user.click(screen.getByRole('button', { name: 'Rechazar reserva' }));
  await waitFor(() => {
    expect(calls.some((call) => call.url.endsWith('/reject'))).toBe(true);
  });

  await user.click(screen.getByRole('button', { name: 'Aprobada' }));
  await waitFor(() => {
    expect(calls.some((call) => call.url.includes('status=APPROVED'))).toBe(
      true,
    );
  });
});
