import { QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { createQueryClient } from '@/lib/query-client.js';
import { render } from '@testing-library/react';
import { VehicleFormDialog } from './vehicle-form.js';
import { toVehicleWrite } from './schema.js';
import { installFetch } from '@/test/mock-api.js';

it('converts the daily rate from dollars to cents', () => {
  expect(
    toVehicleWrite({
      licensePlate: 'ABC123',
      brand: 'Toyota',
      model: 'Corolla',
      year: '2024',
      dailyRate: '45.5',
      status: 'AVAILABLE',
      category: 'SEDAN',
    }).dailyRate,
  ).toBe(4550);
});

it('requires a license plate before saving', async () => {
  const queryClient = createQueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <VehicleFormDialog open vehicle={null} onOpenChange={() => undefined} />
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Save Vehicle' }));
  expect(
    await screen.findByText('License plate is required'),
  ).toBeInTheDocument();
});

it('submits a new vehicle in API cents', async () => {
  const calls = installFetch([
    {
      method: 'POST',
      match: (url) => url.endsWith('/vehicles'),
      status: 201,
      body: { id: 'vehicle-new' },
    },
  ]);
  const queryClient = createQueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <VehicleFormDialog open vehicle={null} onOpenChange={() => undefined} />
    </QueryClientProvider>,
  );
  const user = userEvent.setup();

  await user.type(screen.getByLabelText('License Plate'), '9RF-4021');
  await user.type(screen.getByLabelText('Year'), '2026');
  await user.type(screen.getByLabelText('Brand'), 'Polestar');
  await user.type(screen.getByLabelText('Model'), '4');
  await user.type(screen.getByLabelText('Daily Rate ($/day)'), '95');
  await user.click(screen.getByRole('button', { name: 'Save Vehicle' }));

  await waitFor(() => expect(calls).toHaveLength(1));
  const body = JSON.parse(String(calls[0]?.init?.body));
  expect(body).toMatchObject({
    licensePlate: '9RF-4021',
    brand: 'Polestar',
    model: '4',
    year: 2026,
    dailyRate: 9500,
    status: 'AVAILABLE',
    category: 'SEDAN',
    imageUrl: null,
  });
});

it('sends a studio photo as a file', async () => {
  const calls = installFetch([
    {
      method: 'POST',
      match: (url) => url.endsWith('/vehicles'),
      status: 201,
      body: { id: 'vehicle-new' },
    },
  ]);
  const queryClient = createQueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <VehicleFormDialog open vehicle={null} onOpenChange={() => undefined} />
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('License Plate'), '9RF-4021');
  await user.type(screen.getByLabelText('Year'), '2026');
  await user.type(screen.getByLabelText('Brand'), 'Polestar');
  await user.type(screen.getByLabelText('Model'), '4');
  await user.type(screen.getByLabelText('Daily Rate ($/day)'), '95');
  await user.selectOptions(screen.getByLabelText('Category'), 'SUV');
  await user.upload(
    screen.getByLabelText('Upload Vehicle Studio Photo'),
    new File(['photo'], 'studio.png', { type: 'image/png' }),
  );
  await user.click(screen.getByRole('button', { name: 'Save Vehicle' }));

  await waitFor(() => expect(calls).toHaveLength(1));
  const body = calls[0]?.init?.body;
  expect(body).toBeInstanceOf(FormData);
  const form = body as FormData;
  expect(form.get('category')).toBe('SUV');
  expect(form.get('image')).toBeInstanceOf(File);
});
