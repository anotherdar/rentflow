import type { VehicleDeal } from '@rentflow/shared';
import type { RentflowClient } from '../client.js';

export type DealWrite = {
  vehicleId: string;
  percentOff: number;
  startsAt: string;
  endsAt: string;
};

export function listDeals(client: RentflowClient): Promise<VehicleDeal[]> {
  return client.request<VehicleDeal[]>('/api/v1/deals');
}

export function createDeal(
  client: RentflowClient,
  body: DealWrite,
): Promise<VehicleDeal> {
  return client.request<VehicleDeal>('/api/v1/deals', {
    method: 'POST',
    body,
  });
}

export function updateDeal(
  client: RentflowClient,
  id: string,
  body: Partial<DealWrite>,
): Promise<VehicleDeal> {
  return client.request<VehicleDeal>(
    `/api/v1/deals/${encodeURIComponent(id)}`,
    { method: 'PATCH', body },
  );
}

export function deleteDeal(client: RentflowClient, id: string): Promise<void> {
  return client.request<void>(`/api/v1/deals/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
