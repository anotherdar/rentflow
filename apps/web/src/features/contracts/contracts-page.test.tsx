import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import {
  admin,
  approvedReservation,
  client,
  contractSummary,
} from '@/test/fixtures.js';
import { installFetch } from '@/test/mock-api.js';
import { renderApp } from '@/test/render-app.js';

it('inspects a contract and requests its PDF', async () => {
  vi.spyOn(window, 'open').mockImplementation(() => null);
  const calls = installFetch([
    { match: (url) => url.endsWith('/users/me'), body: admin },
    { match: (url) => url.endsWith('/users'), body: [admin, client] },
    {
      match: (url) => url.includes('/api/v1/reservations'),
      body: [approvedReservation],
    },
    {
      match: (url) => url.endsWith('/contracts/contract-1/pdf'),
      body: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
    },
    {
      match: (url) => url.endsWith('/contracts/contract-1/license'),
      body: new Blob(['license'], { type: 'image/jpeg' }),
    },
    {
      match: (url) => url.endsWith('/contracts/contract-1'),
      body: contractSummary,
    },
    {
      match: (url) => url.endsWith('/contracts'),
      body: [contractSummary],
    },
  ]);
  renderApp('/contracts', 'admin-token');
  const user = userEvent.setup();

  expect(
    await screen.findByAltText('Licencia de conducir'),
  ).toBeInTheDocument();
  expect(screen.getByText('La firma está en el PDF.')).toBeInTheDocument();
  expect(screen.getAllByText('Jordan Cole').length).toBeGreaterThan(0);
  expect(screen.getAllByText(/Corolla/).length).toBeGreaterThan(0);

  await user.click(screen.getByRole('button', { name: 'Descargar PDF' }));
  await waitFor(() => {
    expect(
      calls.some(
        (call) =>
          call.url.endsWith('/contracts/contract-1/pdf') &&
          call.init?.headers instanceof Headers &&
          call.init.headers.get('Authorization') === 'Bearer admin-token',
      ),
    ).toBe(true);
  });
});
