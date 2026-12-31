import type { RentalTerms } from '@rentflow/shared';
import type { RentflowClient } from '../client.js';

export function getRentalTerms(
  client: RentflowClient,
  agencyId?: string,
): Promise<RentalTerms> {
  const query = agencyId ? `?agencyId=${encodeURIComponent(agencyId)}` : '';
  return client.request<RentalTerms>(`/api/v1/rental-terms${query}`);
}

export function updateRentalTerms(
  client: RentflowClient,
  body: { body: string },
): Promise<RentalTerms> {
  return client.request<RentalTerms>('/api/v1/rental-terms', {
    method: 'PATCH',
    body,
  });
}
