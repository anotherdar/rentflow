import type { RentalTerms } from '@rentflow/shared';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useRef } from 'react';
import { useRentflowClient, type MutationHandlers } from '../client.js';
import { getRentalTerms, updateRentalTerms } from './api.js';

export const rentalTermsKeys = {
  current: ['rental-terms'] as const,
};

export function useRentalTerms(options?: { enabled?: boolean }) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: rentalTermsKeys.current,
    queryFn: () => getRentalTerms(client),
    ...(options?.enabled !== undefined ? { enabled: options.enabled } : {}),
  });
}

export function useUpdateRentalTerms(
  handlers?: MutationHandlers<RentalTerms, { body: string }>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (values: { body: string }) =>
      updateRentalTerms(client, values),
    onSuccess: async (terms, variables) => {
      await queryClient.invalidateQueries({
        queryKey: rentalTermsKeys.current,
      });
      await handlersRef.current?.onSuccess?.(terms, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}
