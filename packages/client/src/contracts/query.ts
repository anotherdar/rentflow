import type { ContractSummary, Page } from '@rentflow/shared';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useRef } from 'react';
import { useRentflowClient, type MutationHandlers } from '../client.js';
import { reservationKeys } from '../reservations/query.js';
import { userKeys } from '../users/query.js';
import { vehicleKeys } from '../vehicles/query.js';
import {
  createContract,
  fetchContractLicense,
  fetchContractPdf,
  getContract,
  listContracts,
} from './api.js';
import type { ContractCreate } from './interface.js';

export const contractKeys = {
  list: ['contracts'] as const,
  detail: (id: string) => ['contracts', id] as const,
  license: (id: string) => ['contracts', id, 'license'] as const,
};

export function useCreateContract(
  handlers?: MutationHandlers<ContractSummary, ContractCreate>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (input: ContractCreate) => createContract(client, input),
    onSuccess: async (data, variables) => {
      await queryClient.invalidateQueries({ queryKey: contractKeys.list });
      await queryClient.invalidateQueries({ queryKey: reservationKeys.all });
      await queryClient.invalidateQueries({ queryKey: vehicleKeys.all });
      await queryClient.invalidateQueries({ queryKey: userKeys.me });
      await handlersRef.current?.onSuccess?.(data, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useContracts(): UseQueryResult<ContractSummary[]>;
export function useContracts(
  query:
    { page: number; pageSize?: number } | { page?: number; pageSize: number },
): UseQueryResult<Page<ContractSummary>>;
export function useContracts(query?: {
  page?: number;
  pageSize?: number;
}): UseQueryResult<ContractSummary[] | Page<ContractSummary>> {
  const client = useRentflowClient();
  const paged = query?.page !== undefined || query?.pageSize !== undefined;
  return useQuery<ContractSummary[] | Page<ContractSummary>>({
    queryKey: paged
      ? ([
          ...contractKeys.list,
          query?.page ?? 'all',
          query?.pageSize ?? 'all',
        ] as const)
      : contractKeys.list,
    queryFn: () => {
      if (
        !query ||
        (query.page === undefined && query.pageSize === undefined)
      ) {
        return listContracts(client);
      }
      if (query.page !== undefined && query.pageSize !== undefined) {
        return listContracts(client, {
          page: query.page,
          pageSize: query.pageSize,
        });
      }
      if (query.page !== undefined) {
        return listContracts(client, { page: query.page });
      }
      if (query.pageSize === undefined) throw new Error('pageSize is required');
      return listContracts(client, { pageSize: query.pageSize });
    },
  });
}

export function useContract(id?: string) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: contractKeys.detail(id ?? 'unselected'),
    queryFn: () => {
      if (!id) throw new Error('Contract is required');
      return getContract(client, id);
    },
    enabled: Boolean(id),
  });
}

export function useContractPdf() {
  const client = useRentflowClient();
  return useMutation({
    mutationFn: (id: string) => fetchContractPdf(client, id),
  });
}

export function useContractLicense(id?: string) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: contractKeys.license(id ?? 'unselected'),
    queryFn: () => {
      if (!id) throw new Error('Contract is required');
      return fetchContractLicense(client, id);
    },
    enabled: Boolean(id),
    retry: false,
  });
}
