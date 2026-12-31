import type {
  AgencyCampaign,
  AgencyPayment,
  AgencyPlan,
  OwnerAgencyDetail,
  OwnerAgencyRow,
  OwnerReport,
  OwnerUser,
  OwnerUserDetail,
  Page,
  PaymentKind,
  VehicleBoost,
} from '@rentflow/shared';
import { queryString, type RentflowClient } from '../client.js';
import type {
  OwnerAgencyFilter,
  OwnerStaffCreate,
  OwnerUserFilter,
} from './interface.js';

export function listOwnerAgencies(
  client: RentflowClient,
): Promise<OwnerAgencyRow[]>;
export function listOwnerAgencies(
  client: RentflowClient,
  query:
    { page: number; pageSize?: number } | { page?: number; pageSize: number },
): Promise<Page<OwnerAgencyRow>>;
export function listOwnerAgencies(
  client: RentflowClient,
  query?: OwnerAgencyFilter,
): Promise<OwnerAgencyRow[] | Page<OwnerAgencyRow>> {
  return client.request<OwnerAgencyRow[] | Page<OwnerAgencyRow>>(
    `/api/v1/owner/agencies${queryString({
      page: query?.page === undefined ? undefined : String(query.page),
      pageSize:
        query?.pageSize === undefined ? undefined : String(query.pageSize),
    })}`,
  );
}

export function getOwnerAgency(
  client: RentflowClient,
  id: string,
): Promise<OwnerAgencyDetail> {
  return client.request<OwnerAgencyDetail>(
    `/api/v1/owner/agencies/${encodeURIComponent(id)}`,
  );
}

export function suspendOwnerAgency(
  client: RentflowClient,
  id: string,
): Promise<OwnerAgencyDetail> {
  return client.request<OwnerAgencyDetail>(
    `/api/v1/owner/agencies/${encodeURIComponent(id)}/suspend`,
    { method: 'POST' },
  );
}

export function restoreOwnerAgency(
  client: RentflowClient,
  id: string,
): Promise<OwnerAgencyDetail> {
  return client.request<OwnerAgencyDetail>(
    `/api/v1/owner/agencies/${encodeURIComponent(id)}/restore`,
    { method: 'POST' },
  );
}

export function listOwnerUsers(client: RentflowClient): Promise<OwnerUser[]>;
export function listOwnerUsers(
  client: RentflowClient,
  query: { role?: OwnerUserFilter['role']; q?: string },
): Promise<OwnerUser[]>;
export function listOwnerUsers(
  client: RentflowClient,
  query: OwnerUserFilter &
    ({ page: number; pageSize?: number } | { page?: number; pageSize: number }),
): Promise<Page<OwnerUser>>;
export function listOwnerUsers(
  client: RentflowClient,
  query?: OwnerUserFilter,
): Promise<OwnerUser[] | Page<OwnerUser>> {
  return client.request<OwnerUser[] | Page<OwnerUser>>(
    `/api/v1/owner/users${queryString({
      role: query?.role,
      q: query?.q,
      page: query?.page === undefined ? undefined : String(query.page),
      pageSize:
        query?.pageSize === undefined ? undefined : String(query.pageSize),
    })}`,
  );
}

export function getOwnerUser(
  client: RentflowClient,
  id: string,
): Promise<OwnerUserDetail> {
  return client.request<OwnerUserDetail>(
    `/api/v1/owner/users/${encodeURIComponent(id)}`,
  );
}

export function createOwnerStaff(
  client: RentflowClient,
  body: OwnerStaffCreate,
): Promise<OwnerUser> {
  if (!body.password) throw new Error('Password is required');
  return client.request<OwnerUser>('/api/v1/owner/users', {
    method: 'POST',
    body,
  });
}

export function suspendOwnerUser(
  client: RentflowClient,
  id: string,
): Promise<OwnerUser> {
  return client.request<OwnerUser>(
    `/api/v1/owner/users/${encodeURIComponent(id)}/suspend`,
    { method: 'POST' },
  );
}

export function restoreOwnerUser(
  client: RentflowClient,
  id: string,
): Promise<OwnerUser> {
  return client.request<OwnerUser>(
    `/api/v1/owner/users/${encodeURIComponent(id)}/restore`,
    { method: 'POST' },
  );
}

export function unlockOwnerUser(
  client: RentflowClient,
  id: string,
): Promise<OwnerUser> {
  return client.request<OwnerUser>(
    `/api/v1/owner/users/${encodeURIComponent(id)}/unlock`,
    { method: 'POST' },
  );
}

export function getOwnerReport(client: RentflowClient): Promise<OwnerReport> {
  return client.request<OwnerReport>('/api/v1/owner/report');
}

export function listOwnerPayments(
  client: RentflowClient,
  agencyId: string,
): Promise<AgencyPayment[]> {
  return client.request<AgencyPayment[]>(
    `/api/v1/owner/agencies/${encodeURIComponent(agencyId)}/payments`,
  );
}

export function recordOwnerPayment(
  client: RentflowClient,
  agencyId: string,
  body: { amountCents: number; kind: PaymentKind; paidAt: string },
): Promise<AgencyPayment> {
  return client.request<AgencyPayment>(
    `/api/v1/owner/agencies/${encodeURIComponent(agencyId)}/payments`,
    { method: 'POST', body },
  );
}

export function setOwnerPlan(
  client: RentflowClient,
  agencyId: string,
  body: { plan: AgencyPlan; vehicleCap?: number | null },
): Promise<OwnerAgencyDetail> {
  return client.request<OwnerAgencyDetail>(
    `/api/v1/owner/agencies/${encodeURIComponent(agencyId)}/plan`,
    { method: 'PATCH', body },
  );
}

export function listOwnerBoosts(
  client: RentflowClient,
  agencyId: string,
): Promise<VehicleBoost[]> {
  return client.request<VehicleBoost[]>(
    `/api/v1/owner/agencies/${encodeURIComponent(agencyId)}/boosts`,
  );
}

export function listOwnerCampaigns(
  client: RentflowClient,
  agencyId: string,
): Promise<AgencyCampaign[]> {
  return client.request<AgencyCampaign[]>(
    `/api/v1/owner/agencies/${encodeURIComponent(agencyId)}/campaigns`,
  );
}

export function createOwnerBoost(
  client: RentflowClient,
  vehicleId: string,
  body: { startsAt: string; endsAt: string },
): Promise<VehicleBoost> {
  return client.request<VehicleBoost>(
    `/api/v1/owner/vehicles/${encodeURIComponent(vehicleId)}/boosts`,
    { method: 'POST', body },
  );
}

export function deleteOwnerBoost(
  client: RentflowClient,
  id: string,
): Promise<void> {
  return client.request<void>(
    `/api/v1/owner/boosts/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  );
}

export function createOwnerCampaign(
  client: RentflowClient,
  agencyId: string,
  body: { startsAt: string; endsAt: string },
): Promise<AgencyCampaign> {
  return client.request<AgencyCampaign>(
    `/api/v1/owner/agencies/${encodeURIComponent(agencyId)}/campaigns`,
    { method: 'POST', body },
  );
}

export function deleteOwnerCampaign(
  client: RentflowClient,
  id: string,
): Promise<void> {
  return client.request<void>(
    `/api/v1/owner/campaigns/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  );
}
