import type {
  AgencyListItem,
  AgencyOffice,
  AgencyProfile,
  BillingCycle,
} from '@rentflow/shared';
import {
  formBody,
  type RentflowClient,
  type UploadFile,
} from '../client.js';
import type { AgencyUpdate } from './interface.js';

export function listAgencies(
  client: RentflowClient,
): Promise<AgencyListItem[]> {
  return client.publicRequest<AgencyListItem[]>('/api/v1/agencies');
}

export function getAgency(
  client: RentflowClient,
  slug: string,
): Promise<AgencyProfile> {
  return client.publicRequest<AgencyProfile>(
    `/api/v1/agencies/${encodeURIComponent(slug)}`,
  );
}

export function currentAgency(client: RentflowClient): Promise<AgencyOffice> {
  return client.request<AgencyOffice>('/api/v1/agencies/me');
}

export function updateBillingCycle(
  client: RentflowClient,
  billingCycle: BillingCycle,
): Promise<AgencyOffice> {
  return client.request<AgencyOffice>('/api/v1/agencies/me/billing-cycle', {
    method: 'PATCH',
    body: { billingCycle },
  });
}

export function updateAgency(
  client: RentflowClient,
  body: AgencyUpdate,
): Promise<AgencyProfile> {
  return client.request<AgencyProfile>('/api/v1/agencies/me', {
    method: 'PATCH',
    body,
  });
}

export function uploadAgencyLogo(
  client: RentflowClient,
  logo: UploadFile,
): Promise<AgencyProfile> {
  return client.sendForm<AgencyProfile>(
    '/api/v1/agencies/me/logo',
    'POST',
    formBody({}, { key: 'logo', file: logo }),
  );
}
