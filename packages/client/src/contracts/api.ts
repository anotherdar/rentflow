import type { ContractSummary, Page } from '@rentflow/shared';
import { formBody, queryString, type RentflowClient } from '../client.js';
import type { ContractCreate } from './interface.js';

export function createContract(
  client: RentflowClient,
  input: ContractCreate,
): Promise<ContractSummary> {
  return client.sendForm<ContractSummary>(
    '/api/v1/contracts',
    'POST',
    formBody(
      { reservationId: input.reservationId },
      input.driverLicense
        ? { key: 'driverLicense', file: input.driverLicense }
        : null,
      [{ key: 'signature', file: input.signature }],
    ),
  );
}

export function listContracts(
  client: RentflowClient,
): Promise<ContractSummary[]>;
export function listContracts(
  client: RentflowClient,
  query:
    { page: number; pageSize?: number } | { page?: number; pageSize: number },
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
): Promise<ContractSummary> {
  return client.request<ContractSummary>(
    `/api/v1/contracts/${encodeURIComponent(id)}`,
  );
}

export function fetchContractPdf(
  client: RentflowClient,
  id: string,
): Promise<Blob> {
  return client.fetchBlob(`/api/v1/contracts/${encodeURIComponent(id)}/pdf`);
}

export function fetchContractLicense(
  client: RentflowClient,
  id: string,
): Promise<Blob> {
  return client.fetchBlob(
    `/api/v1/contracts/${encodeURIComponent(id)}/license`,
  );
}
