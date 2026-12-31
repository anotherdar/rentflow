import { expect, it } from 'vitest';
import { bookingDealRate, catalogDealRate } from './deal-price';
import type { Vehicle } from '@rentflow/shared';

const car: Vehicle = {
  id: 'v1',
  agencyId: 'a1',
  licensePlate: 'ABC123',
  brand: 'Toyota',
  model: 'Corolla',
  year: 2024,
  dailyRate: 4500,
  currency: 'USD',
  status: 'AVAILABLE',
  categoryId: 'c1',
  imageUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  dealDailyRate: 4050,
  dealStartsAt: '2099-01-01',
  dealEndsAt: '2099-01-31',
};

it('hides a future deal on the catalog and uses it on a matching start date', () => {
  expect(catalogDealRate(car)).toBeNull();
  expect(bookingDealRate(car, '2099-01-10')).toBe(4050);
  expect(bookingDealRate(car, '2099-02-01')).toBe(4500);
});
