import type { Reservation } from '@rentflow/shared';
import { queryString, type RentflowClient } from '../client.js';
import type {
  ReservationFilter,
  ReservationStatusChange,
} from './interface.js';

export function listReservations(
  client: RentflowClient,
  filter?: ReservationFilter,
): Promise<Reservation[]> {
  return client.request<Reservation[]>(
    `/api/v1/reservations${queryString({
      status: filter?.status,
      userId: filter?.userId,
    })}`,
  );
}

export function approveReservation(
  client: RentflowClient,
  id: string,
): Promise<Reservation> {
  return client.request<Reservation>(
    `/api/v1/reservations/${encodeURIComponent(id)}/approve`,
    { method: 'POST' },
  );
}

export function rejectReservation(
  client: RentflowClient,
  id: string,
): Promise<Reservation> {
  return client.request<Reservation>(
    `/api/v1/reservations/${encodeURIComponent(id)}/reject`,
    { method: 'POST' },
  );
}

export function setReservationStatus(
  client: RentflowClient,
  id: string,
  status: ReservationStatusChange['status'],
): Promise<Reservation> {
  return client.request<Reservation>(
    `/api/v1/reservations/${encodeURIComponent(id)}/status`,
    { method: 'PATCH', body: { status } },
  );
}
