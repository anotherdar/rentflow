import type { Contract, ContractSummary } from '@rentflow/shared';
import type { RentflowClient } from '../client.js';

export function listContracts(
  client: RentflowClient,
): Promise<ContractSummary[]> {
  return client.request<ContractSummary[]>('/api/v1/contracts');
}

export function getContract(
  client: RentflowClient,
  id: string,
): Promise<Contract> {
  return client.request<Contract>(
    `/api/v1/contracts/${encodeURIComponent(id)}`,
  );
}

export function fetchContractPdf(
  client: RentflowClient,
  id: string,
): Promise<Blob> {
  return client.fetchBlob(`/api/v1/contracts/${encodeURIComponent(id)}/pdf`);
}
