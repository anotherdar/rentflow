import type { Page, Reservation, ReservationStatus } from '@rentflow/shared';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useRef } from 'react';
import { useRentflowClient, type MutationHandlers } from '../client.js';
import {
  approveReservation,
  createReservation,
  listReservations,
  rejectReservation,
  setReservationStatus,
} from './api.js';
import type {
  ReservationCreate,
  ReservationFilter,
  ReservationStatusChange,
} from './interface.js';
import { vehicleKeys } from '../vehicles/query.js';

export const reservationKeys = {
  all: ['reservations'] as const,
  list: (status?: ReservationStatus, userId?: string) => {
    if (userId) {
      return ['reservations', status ?? 'ALL', userId] as const;
    }
    return ['reservations', status ?? 'ALL'] as const;
  },
};

export function useReservations(
  filter?: ReservationFilter,
): UseQueryResult<Reservation[]>;
export function useReservations(
  filter: ReservationFilter &
    ({ page: number; pageSize?: number } | { page?: number; pageSize: number }),
): UseQueryResult<Page<Reservation>>;
export function useReservations(
  filter?: ReservationFilter & { page?: number; pageSize?: number },
): UseQueryResult<Reservation[] | Page<Reservation>> {
  const client = useRentflowClient();
  const paged = filter?.page !== undefined || filter?.pageSize !== undefined;
  return useQuery<Reservation[] | Page<Reservation>>({
    queryKey: paged
      ? ([
          ...reservationKeys.list(filter?.status, filter?.userId),
          filter?.page ?? 'all',
          filter?.pageSize ?? 'all',
        ] as const)
      : reservationKeys.list(filter?.status, filter?.userId),
    queryFn: () => {
      if (
        !filter ||
        (filter.page === undefined && filter.pageSize === undefined)
      ) {
        return listReservations(client, filter);
      }
      if (filter.page !== undefined && filter.pageSize !== undefined) {
        return listReservations(client, {
          status: filter.status,
          userId: filter.userId,
          page: filter.page,
          pageSize: filter.pageSize,
        });
      }
      if (filter.page !== undefined) {
        return listReservations(client, {
          status: filter.status,
          userId: filter.userId,
          page: filter.page,
        });
      }
      if (filter.pageSize === undefined) {
        throw new Error('pageSize is required');
      }
      return listReservations(client, {
        status: filter.status,
        userId: filter.userId,
        pageSize: filter.pageSize,
      });
    },
  });
}

export function useCreateReservation(
  handlers?: MutationHandlers<Reservation, ReservationCreate>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (body: ReservationCreate) => createReservation(client, body),
    onSuccess: async (reservation, variables) => {
      await queryClient.invalidateQueries({ queryKey: reservationKeys.all });
      await queryClient.invalidateQueries({ queryKey: vehicleKeys.all });
      await handlersRef.current?.onSuccess?.(reservation, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useApproveReservation(
  handlers?: MutationHandlers<Reservation, string>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (id: string) => approveReservation(client, id),
    onSuccess: async (reservation, id) => {
      await queryClient.invalidateQueries({ queryKey: reservationKeys.all });
      await handlersRef.current?.onSuccess?.(reservation, id);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useRejectReservation(
  handlers?: MutationHandlers<Reservation, string>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (id: string) => rejectReservation(client, id),
    onSuccess: async (reservation, id) => {
      await queryClient.invalidateQueries({ queryKey: reservationKeys.all });
      await handlersRef.current?.onSuccess?.(reservation, id);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useSetReservationStatus(
  handlers?: MutationHandlers<Reservation, ReservationStatusChange>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (input: ReservationStatusChange) =>
      setReservationStatus(client, input.id, input.status),
    onSuccess: async (reservation, variables) => {
      await queryClient.invalidateQueries({ queryKey: reservationKeys.all });
      await handlersRef.current?.onSuccess?.(reservation, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}
