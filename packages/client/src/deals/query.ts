import type { VehicleDeal } from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { useRentflowClient, type MutationHandlers } from '../client.js';
import {
  createDeal,
  deleteDeal,
  listDeals,
  updateDeal,
  type DealWrite,
} from './api.js';

export const dealKeys = {
  list: ['deals'] as const,
};

export function useDeals() {
  const client = useRentflowClient();
  return useQuery({
    queryKey: dealKeys.list,
    queryFn: () => listDeals(client),
  });
}

export function useCreateDeal(handlers?: MutationHandlers<VehicleDeal, DealWrite>) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (body: DealWrite) => createDeal(client, body),
    onSuccess: async (deal, variables) => {
      await queryClient.invalidateQueries({ queryKey: dealKeys.list });
      await handlersRef.current?.onSuccess?.(deal, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useUpdateDeal(
  handlers?: MutationHandlers<VehicleDeal, { id: string } & Partial<DealWrite>>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Partial<DealWrite>) =>
      updateDeal(client, id, body),
    onSuccess: async (deal, variables) => {
      await queryClient.invalidateQueries({ queryKey: dealKeys.list });
      await handlersRef.current?.onSuccess?.(deal, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useDeleteDeal(handlers?: MutationHandlers<void, string>) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (id: string) => deleteDeal(client, id),
    onSuccess: async (result, variables) => {
      await queryClient.invalidateQueries({ queryKey: dealKeys.list });
      await handlersRef.current?.onSuccess?.(result, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}
