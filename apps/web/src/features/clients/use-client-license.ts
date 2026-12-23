import { useContractLicense } from '@rentflow/client';

export function useClientLicense(contractId?: string) {
  return useContractLicense(contractId);
}
