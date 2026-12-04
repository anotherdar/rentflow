import type { Page, Reservation } from '@rentflow/shared';
import { queryString, type RentflowClient } from '../client.js';
import type {
  ReservationCreate,
  ReservationFilter,
  ReservationStatusChange,
} from './interface.js';

export function createReservation(
  client: RentflowClient,
  body: ReservationCreate,
): Promise<Reservation> {
  return client.request<Reservation>('/api/v1/reservations', {
    method: 'POST',
    body,
  });
}

export function listReservations(
  client: RentflowClient,
  filter?: ReservationFilter,
): Promise<Reservation[]>;
export function listReservations(
  client: RentflowClient,
  filter: ReservationFilter &
    ({ page: number; pageSize?: number } | { page?: number; pageSize: number }),
): Promise<Page<Reservation>>;
export function listReservations(
  client: RentflowClient,
  filter?: ReservationFilter & { page?: number; pageSize?: number },
): Promise<Reservation[] | Page<Reservation>> {
  return client.request<Reservation[] | Page<Reservation>>(
    `/api/v1/reservations${queryString({
      status: filter?.status,
      userId: filter?.userId,
      page: filter?.page === undefined ? undefined : String(filter.page),
      pageSize:
        filter?.pageSize === undefined ? undefined : String(filter.pageSize),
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
