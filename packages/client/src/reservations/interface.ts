import type { ReservationStatus } from '@rentflow/shared';

export type ReservationFilter = {
  status?: ReservationStatus;
  userId?: string;
};

export type ReservationStatusChange = {
  id: string;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
};
