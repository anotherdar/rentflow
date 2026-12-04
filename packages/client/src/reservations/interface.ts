import type { ReservationStatus } from '@rentflow/shared';

export type ReservationCreate = {
  vehicleId: string;
  startDate: string;
  endDate: string;
};

export type ReservationFilter = {
  status?: ReservationStatus;
  userId?: string;
};

export type ReservationStatusChange = {
  id: string;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
};
