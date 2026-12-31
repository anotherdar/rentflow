import type {
  Page,
  Vehicle,
  VehicleCatalogItem,
  VehicleStatus,
} from '@rentflow/shared';
import {
  formBody,
  queryString,
  type RentflowClient,
  type UploadFile,
} from '../client.js';
import type { VehicleCreate, VehicleWrite } from './interface.js';

export type VehicleCatalogQuery = {
  q?: string;
  categoryId?: string;
  category?: string;
  agencyId?: string;
  agencySlug?: string;
  page?: number;
  pageSize?: number;
};

export function listVehicleCatalog(
  client: RentflowClient,
  query: VehicleCatalogQuery = {},
): Promise<Page<VehicleCatalogItem>> {
  return client.request<Page<VehicleCatalogItem>>(
    `/api/v1/vehicles/catalog${queryString({
      q: query.q,
      categoryId: query.categoryId,
      category: query.category,
      agencyId: query.agencyId,
      agencySlug: query.agencySlug,
      page: query.page === undefined ? undefined : String(query.page),
      pageSize:
        query.pageSize === undefined ? undefined : String(query.pageSize),
    })}`,
  );
}

export function getVehicle(
  client: RentflowClient,
  id: string,
): Promise<Vehicle> {
  return client.request<Vehicle>(`/api/v1/vehicles/${encodeURIComponent(id)}`);
}

export type VehicleListQuery = {
  status?: VehicleStatus;
  page?: number;
  pageSize?: number;
};

export function listVehicles(
  client: RentflowClient,
  query?: { status?: VehicleStatus },
): Promise<Vehicle[]>;
export function listVehicles(
  client: RentflowClient,
  query:
    | { status?: VehicleStatus; page: number; pageSize?: number }
    | { status?: VehicleStatus; page?: number; pageSize: number },
): Promise<Page<Vehicle>>;
export function listVehicles(
  client: RentflowClient,
  query?: VehicleListQuery,
): Promise<Vehicle[] | Page<Vehicle>> {
  return client.request<Vehicle[] | Page<Vehicle>>(
    `/api/v1/vehicles${queryString({
      status: query?.status,
      page: query?.page === undefined ? undefined : String(query.page),
      pageSize:
        query?.pageSize === undefined ? undefined : String(query.pageSize),
    })}`,
  );
}

export function createVehicle(
  client: RentflowClient,
  body: VehicleCreate,
  image?: UploadFile | null,
): Promise<Vehicle> {
  if (!image) {
    return client.request<Vehicle>('/api/v1/vehicles', {
      method: 'POST',
      body,
    });
  }
  return client.sendForm<Vehicle>(
    '/api/v1/vehicles',
    'POST',
    formBody(body, { key: 'image', file: image }),
  );
}

export function updateVehicle(
  client: RentflowClient,
  id: string,
  body: Partial<VehicleWrite>,
  image?: UploadFile | null,
): Promise<Vehicle> {
  const path = `/api/v1/vehicles/${encodeURIComponent(id)}`;
  if (!image) {
    return client.request<Vehicle>(path, { method: 'PATCH', body });
  }
  return client.sendForm<Vehicle>(
    path,
    'PATCH',
    formBody(body, { key: 'image', file: image }),
  );
}

export function deleteVehicle(
  client: RentflowClient,
  id: string,
): Promise<void> {
  return client.requestVoid(
    `/api/v1/vehicles/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    'clear',
  );
}
