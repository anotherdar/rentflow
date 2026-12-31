import type { RentalTerms } from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { useRentflowClient, type MutationHandlers } from '../client.js';
import { getRentalTerms, updateRentalTerms } from './api.js';

export const rentalTermsKeys = {
  current: (agencyId?: string) =>
    ['rental-terms', agencyId ?? 'office'] as const,
};

export function useRentalTerms(options?: {
  enabled?: boolean;
  agencyId?: string;
}) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: rentalTermsKeys.current(options?.agencyId),
    queryFn: () => getRentalTerms(client, options?.agencyId),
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
    mutationFn: (values: { body: string }) => updateRentalTerms(client, values),
    onSuccess: async (terms, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ['rental-terms'],
      });
      await handlersRef.current?.onSuccess?.(terms, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}
