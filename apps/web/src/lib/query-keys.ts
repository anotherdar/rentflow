import type { ReservationStatus, VehicleStatus } from '@rentflow/shared';

export const queryKeys = {
  me: ['me'] as const,
  vehicles: (status?: VehicleStatus) => ['vehicles', status ?? 'ALL'] as const,
  categories: ['vehicle-categories'] as const,
  reservations: (status?: ReservationStatus) =>
    ['reservations', status ?? 'ALL'] as const,
  users: ['users'] as const,
  contracts: ['contracts'] as const,
  contract: (id: string) => ['contracts', id] as const,
};
