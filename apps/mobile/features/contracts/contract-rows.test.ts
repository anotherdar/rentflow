import { describe, expect, it } from 'vitest';
import {
  buildContractRows,
  filterContractRows,
} from '@/features/contracts/contract-rows';

const range = (start: string, end: string) => `${start}–${end}`;

describe('contract rows', () => {
  it('includes pending, signed, and approved unsigned reservations', () => {
    const rows = buildContractRows(
      [
        {
          id: 'c1',
          reservationId: 'r1',
          pdfUrl: '/pdf/1',
          signedAt: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 'c2',
          reservationId: 'r2',
          pdfUrl: '/pdf/2',
          signedAt: '2026-01-02T00:00:00.000Z',
        },
      ],
      [
        {
          id: 'r1',
          agencyId: 'a1',
          userId: 'u1',
          vehicleId: 'v1',
          startDate: '2026-12-04',
          endDate: '2026-12-07',
          totalCost: 100,
          currency: 'USD',
          status: 'ACTIVE',
          createdAt: '2026-01-01T00:00:00.000Z',
          vehicle: {
            licensePlate: '7RF-9421',
            brand: 'Polestar',
            model: '2',
            dailyRate: 100,
          },
        },
        {
          id: 'r2',
          agencyId: 'a1',
          userId: 'u1',
          vehicleId: 'v2',
          startDate: '2026-11-14',
          endDate: '2026-11-16',
          totalCost: 100,
          currency: 'USD',
          status: 'COMPLETED',
          createdAt: '2026-01-01T00:00:00.000Z',
          vehicle: {
            licensePlate: '6MC-2088',
            brand: 'MINI',
            model: 'Cooper SE',
            dailyRate: 100,
          },
        },
        {
          id: 'r3',
          agencyId: 'a1',
          userId: 'u1',
          vehicleId: 'v3',
          startDate: '2026-12-12',
          endDate: '2026-12-15',
          totalCost: 100,
          currency: 'USD',
          status: 'APPROVED',
          createdAt: '2026-01-01T00:00:00.000Z',
          vehicle: {
            licensePlate: '8EV-3104',
            brand: 'Rivian',
            model: 'R1S',
            dailyRate: 100,
          },
        },
        {
          id: 'r4',
          agencyId: 'a1',
          userId: 'u1',
          vehicleId: 'v4',
          startDate: '2026-12-20',
          endDate: '2026-12-22',
          totalCost: 100,
          currency: 'USD',
          status: 'PENDING',
          createdAt: '2026-01-01T00:00:00.000Z',
          vehicle: {
            licensePlate: '9PD-1001',
            brand: 'Tesla',
            model: 'Model 3',
            dailyRate: 100,
          },
        },
      ],
      range,
    );

    expect(filterContractRows(rows, 'active').map((row) => row.key)).toEqual([
      'none-r4',
      'c1',
      'sign-r3',
    ]);
    expect(filterContractRows(rows, 'history').map((row) => row.key)).toEqual([
      'c2',
    ]);
    expect(rows.find((row) => row.key === 'none-r4')?.action).toBe('none');
    expect(rows.find((row) => row.key === 'sign-r3')?.action).toBe('sign');
    expect(rows.find((row) => row.key === 'c1')?.name).toBe('Polestar 2');
  });
});
