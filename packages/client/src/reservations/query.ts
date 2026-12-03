import type { Reservation, ReservationStatus } from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { useRentflowClient, type MutationHandlers } from '../client.js';
import {
  approveReservation,
  listReservations,
  rejectReservation,
  setReservationStatus,
} from './api.js';
import type {
  ReservationFilter,
  ReservationStatusChange,
} from './interface.js';

export const reservationKeys = {
  all: ['reservations'] as const,
  list: (status?: ReservationStatus, userId?: string) => {
    if (userId) {
      return ['reservations', status ?? 'ALL', userId] as const;
    }
    return ['reservations', status ?? 'ALL'] as const;
  },
};

export function useReservations(filter?: ReservationFilter) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: reservationKeys.list(filter?.status, filter?.userId),
    queryFn: () => listReservations(client, filter),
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
  });
}
