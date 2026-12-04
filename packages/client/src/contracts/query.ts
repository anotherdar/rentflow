import type { ContractSummary, Page } from '@rentflow/shared';
import { useMutation, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useRentflowClient } from '../client.js';
import { fetchContractPdf, getContract, listContracts } from './api.js';

export const contractKeys = {
  list: ['contracts'] as const,
  detail: (id: string) => ['contracts', id] as const,
};

export function useContracts(): UseQueryResult<ContractSummary[]>;
export function useContracts(
  query:
    | { page: number; pageSize?: number }
    | { page?: number; pageSize: number },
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
      if (!query || (query.page === undefined && query.pageSize === undefined)) {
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
