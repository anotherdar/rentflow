import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api.js';
import { queryKeys } from '@/lib/query-keys.js';

export function useClientLicense(contractId?: string) {
  return useQuery({
    queryKey: queryKeys.contract(contractId ?? 'none'),
    queryFn: () => api.contract(contractId ?? ''),
    enabled: Boolean(contractId),
  });
}
