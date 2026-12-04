import type { Contract, ContractSummary, Page } from '@rentflow/shared';
import { queryString, type RentflowClient } from '../client.js';

export function listContracts(client: RentflowClient): Promise<ContractSummary[]>;
export function listContracts(
  client: RentflowClient,
  query:
    | { page: number; pageSize?: number }
    | { page?: number; pageSize: number },
): Promise<Page<ContractSummary>>;
export function listContracts(
  client: RentflowClient,
  query?: { page?: number; pageSize?: number },
): Promise<ContractSummary[] | Page<ContractSummary>> {
  return client.request<ContractSummary[] | Page<ContractSummary>>(
    `/api/v1/contracts${queryString({
      page: query?.page === undefined ? undefined : String(query.page),
      pageSize:
        query?.pageSize === undefined ? undefined : String(query.pageSize),
    })}`,
  );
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
