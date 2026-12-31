import type {
  AgencyListItem,
  AgencyOffice,
  AgencyProfile,
  BillingCycle,
} from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import {
  useRentflowClient,
  type MutationHandlers,
  type UploadFile,
} from '../client.js';
import {
  currentAgency,
  getAgency,
  listAgencies,
  updateAgency,
  updateBillingCycle,
  uploadAgencyLogo,
} from './api.js';
import type { AgencyUpdate } from './interface.js';

export const agencyKeys = {
  list: ['agencies'] as const,
  detail: (slug: string) => ['agencies', slug] as const,
  me: ['agencies', 'me'] as const,
};

export function useAgencies() {
  const client = useRentflowClient();
  return useQuery({
    queryKey: agencyKeys.list,
    queryFn: () => listAgencies(client),
  });
}

export function useAgency(slug: string | undefined) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: agencyKeys.detail(slug ?? ''),
    queryFn: () => getAgency(client, slug ?? ''),
    enabled: Boolean(slug),
  });
}

export function useCurrentAgency(options?: { enabled?: boolean }) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: agencyKeys.me,
    queryFn: () => currentAgency(client),
    enabled: options?.enabled ?? true,
  });
}

export function useUpdateAgency(
  handlers?: MutationHandlers<AgencyProfile, AgencyUpdate>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (body: AgencyUpdate) => updateAgency(client, body),
    onSuccess: async (agency, variables) => {
      await queryClient.invalidateQueries({ queryKey: agencyKeys.me });
      await queryClient.invalidateQueries({ queryKey: agencyKeys.list });
      await handlersRef.current?.onSuccess?.(agency, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useUpdateBillingCycle(
  handlers?: MutationHandlers<AgencyOffice, BillingCycle>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (billingCycle: BillingCycle) =>
      updateBillingCycle(client, billingCycle),
    onSuccess: async (agency, variables) => {
      queryClient.setQueryData(agencyKeys.me, agency);
      await handlersRef.current?.onSuccess?.(agency, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useUploadAgencyLogo(
  handlers?: MutationHandlers<AgencyProfile, UploadFile>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (logo: UploadFile) => uploadAgencyLogo(client, logo),
    onSuccess: async (agency, variables) => {
      await queryClient.invalidateQueries({ queryKey: agencyKeys.me });
      await queryClient.invalidateQueries({ queryKey: agencyKeys.list });
      await handlersRef.current?.onSuccess?.(agency, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export type { AgencyListItem };
