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
      currency: 'DOP',
      status: 'AVAILABLE',
      categoryId: 'cat-sedan',
    }).dailyRate,
  ).toBe(4550);
  expect(
    toVehicleWrite({
      licensePlate: 'ABC123',
      brand: 'Toyota',
      model: 'Corolla',
      year: '2024',
      dailyRate: '45.5',
      currency: 'DOP',
      status: 'AVAILABLE',
      categoryId: 'cat-sedan',
    }).currency,
  ).toBe('DOP');
});

it('requires a license plate before saving', async () => {
  const queryClient = createQueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <VehicleFormDialog open vehicle={null} onOpenChange={() => undefined} />
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Guardar vehículo' }));
  expect(
    await screen.findByText('La placa es obligatoria'),
  ).toBeInTheDocument();
});

const categories = [
  {
    id: 'cat-sedan',
    name: 'Sedan',
    description: '',
    status: 'ACTIVE',
    vehicleCount: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'cat-suv',
    name: 'SUV',
    description: '',
    status: 'ACTIVE',
    vehicleCount: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

it('submits a new vehicle in API cents', async () => {
  const calls = installFetch([
    {
      match: (url) => url.endsWith('/vehicle-categories'),
      body: categories,
    },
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

  await user.type(screen.getByLabelText('Placa'), '9RF-4021');
  await user.type(screen.getByLabelText('Año'), '2026');
  await user.type(screen.getByLabelText('Marca'), 'Polestar');
  await user.type(screen.getByLabelText('Modelo'), '4');
  await user.type(screen.getByLabelText('Tarifa diaria'), '95');
  expect(
    await screen.findByRole('option', { name: 'Sedan' }),
  ).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Guardar vehículo' }));

  await waitFor(() =>
    expect(calls.filter((call) => call.init?.method === 'POST')).toHaveLength(
      1,
    ),
  );
  const post = calls.find((call) => call.init?.method === 'POST');
  const body = JSON.parse(String(post?.init?.body));
  expect(body).toMatchObject({
    licensePlate: '9RF-4021',
    brand: 'Polestar',
    model: '4',
    year: 2026,
    dailyRate: 9500,
    currency: 'USD',
    status: 'AVAILABLE',
    categoryId: 'cat-sedan',
    imageUrl: null,
  });
});

it('sends a studio photo as a file', async () => {
  const calls = installFetch([
    {
      match: (url) => url.endsWith('/vehicle-categories'),
      body: categories,
    },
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
  await user.type(screen.getByLabelText('Placa'), '9RF-4021');
  await user.type(screen.getByLabelText('Año'), '2026');
  await user.type(screen.getByLabelText('Marca'), 'Polestar');
  await user.type(screen.getByLabelText('Modelo'), '4');
  await user.type(screen.getByLabelText('Tarifa diaria'), '95');
  expect(
    await screen.findByRole('option', { name: 'SUV' }),
  ).toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText('Categoría'), 'cat-suv');
  await user.upload(
    screen.getByLabelText('Subir foto del vehículo'),
    new File(['photo'], 'studio.png', { type: 'image/png' }),
  );
  await user.click(screen.getByRole('button', { name: 'Guardar vehículo' }));

  await waitFor(() =>
    expect(calls.filter((call) => call.init?.method === 'POST')).toHaveLength(
      1,
    ),
  );
  const post = calls.find((call) => call.init?.method === 'POST');
  const body = post?.init?.body;
  expect(body).toBeInstanceOf(FormData);
  const form = body as FormData;
  expect(form.get('categoryId')).toBe('cat-suv');
  expect(form.get('image')).toBeInstanceOf(File);
});
