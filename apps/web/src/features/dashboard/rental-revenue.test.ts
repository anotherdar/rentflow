import { describe, expect, it } from 'vitest';
import type { Reservation } from '@rentflow/shared';
import { monthlyRevenue, rentalRevenue } from './rental-revenue.js';

const base: Omit<
  Reservation,
  'status' | 'currency' | 'totalCost' | 'createdAt'
> = {
  id: 'r1',
  agencyId: 'agency-1',
  userId: 'u1',
  vehicleId: 'v1',
  startDate: '2026-03-01',
  endDate: '2026-03-03',
  vehicle: {
    licensePlate: 'ABC123',
    brand: 'Toyota',
    model: 'Corolla',
    dailyRate: 4500,
  },
};

function row(
  partial: Pick<
    Reservation,
    'status' | 'currency' | 'totalCost' | 'createdAt'
  > &
    Partial<Pick<Reservation, 'id'>>,
): Reservation {
  return { ...base, ...partial };
}

describe('rentalRevenue', () => {
  it('sums active and completed money by currency', () => {
    expect(
      rentalRevenue([
        row({
          status: 'ACTIVE',
          currency: 'USD',
          totalCost: 9000,
          createdAt: '2026-01-01T00:00:00.000Z',
        }),
        row({
          id: 'r2',
          status: 'COMPLETED',
          currency: 'DOP',
          totalCost: 15000,
          createdAt: '2026-01-02T00:00:00.000Z',
        }),
        row({
          id: 'r3',
          status: 'APPROVED',
          currency: 'USD',
          totalCost: 7000,
          createdAt: '2026-01-03T00:00:00.000Z',
        }),
        row({
          id: 'r4',
          status: 'PENDING',
          currency: 'USD',
          totalCost: 5000,
          createdAt: '2026-01-04T00:00:00.000Z',
        }),
        row({
          id: 'r5',
          status: 'CANCELLED',
          currency: 'DOP',
          totalCost: 8000,
          createdAt: '2026-01-05T00:00:00.000Z',
        }),
      ]),
    ).toEqual({ DOP: 15000, USD: 9000 });
  });
});

describe('monthlyRevenue', () => {
  it('fills the last six months and buckets earning reservations', () => {
    const points = monthlyRevenue(
      [
        row({
          status: 'ACTIVE',
          currency: 'USD',
          totalCost: 10000,
          createdAt: '2026-11-15T00:00:00.000Z',
        }),
        row({
          id: 'r2',
          status: 'COMPLETED',
          currency: 'DOP',
          totalCost: 20000,
          createdAt: '2026-12-02T00:00:00.000Z',
        }),
        row({
          id: 'r4',
          status: 'APPROVED',
          currency: 'DOP',
          totalCost: 99999,
          createdAt: '2026-12-02T00:00:00.000Z',
        }),
        row({
          id: 'r3',
          status: 'PENDING',
          currency: 'USD',
          totalCost: 99999,
          createdAt: '2026-12-03T00:00:00.000Z',
        }),
      ],
      'en-US',
      new Date('2026-12-04T12:00:00.000Z'),
    );

    expect(points).toHaveLength(6);
    expect(points[0]?.month).toBe('2026-07');
    expect(points[4]).toMatchObject({ month: '2026-11', USD: 10000, DOP: 0 });
    expect(points[5]).toMatchObject({ month: '2026-12', USD: 0, DOP: 20000 });
  });
});
