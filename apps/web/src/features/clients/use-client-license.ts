import { useContract } from '@rentflow/client';

export function useClientLicense(contractId?: string) {
  return useContract(contractId);
}
