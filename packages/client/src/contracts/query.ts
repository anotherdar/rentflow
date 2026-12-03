import { useMutation, useQuery } from '@tanstack/react-query';
import { useRentflowClient } from '../client.js';
import { fetchContractPdf, getContract, listContracts } from './api.js';

export const contractKeys = {
  list: ['contracts'] as const,
  detail: (id: string) => ['contracts', id] as const,
};

export function useContracts() {
  const client = useRentflowClient();
  return useQuery({
    queryKey: contractKeys.list,
    queryFn: () => listContracts(client),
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
