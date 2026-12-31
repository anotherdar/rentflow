import type {
  ActiveVehicleCategory,
  Page,
  VehicleCategory,
} from '@rentflow/shared';
import { queryString, type RentflowClient } from '../client.js';
import type { CategorySave, CategoryWrite } from './interface.js';

export function listActiveCategories(
  client: RentflowClient,
  agencyId?: string,
): Promise<ActiveVehicleCategory[]> {
  return client.request<ActiveVehicleCategory[]>(
    `/api/v1/vehicle-categories/active${queryString({ agencyId })}`,
  );
}

export function listCategories(
  client: RentflowClient,
): Promise<VehicleCategory[]>;
export function listCategories(
  client: RentflowClient,
  query:
    { page: number; pageSize?: number } | { page?: number; pageSize: number },
): Promise<Page<VehicleCategory>>;
export function listCategories(
  client: RentflowClient,
  query?: { page?: number; pageSize?: number },
): Promise<VehicleCategory[] | Page<VehicleCategory>> {
  return client.request<VehicleCategory[] | Page<VehicleCategory>>(
    `/api/v1/vehicle-categories${queryString({
      page: query?.page === undefined ? undefined : String(query.page),
      pageSize:
        query?.pageSize === undefined ? undefined : String(query.pageSize),
    })}`,
  );
}

export function createCategory(
  client: RentflowClient,
  body: CategoryWrite,
): Promise<VehicleCategory> {
  return client.request<VehicleCategory>('/api/v1/vehicle-categories', {
    method: 'POST',
    body,
  });
}

export function updateCategory(
  client: RentflowClient,
  id: string,
  body: CategoryWrite,
): Promise<VehicleCategory> {
  return client.request<VehicleCategory>(
    `/api/v1/vehicle-categories/${encodeURIComponent(id)}`,
    { method: 'PATCH', body },
  );
}

export function deleteCategory(
  client: RentflowClient,
  id: string,
): Promise<void> {
  return client.requestVoid(
    `/api/v1/vehicle-categories/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    'clear',
  );
}

export function saveCategory(
  client: RentflowClient,
  values: CategorySave,
): Promise<VehicleCategory> {
  const body = {
    name: values.name,
    description: values.description,
    status: values.status,
  };
  if (values.id) return updateCategory(client, values.id, body);
  return createCategory(client, body);
}
