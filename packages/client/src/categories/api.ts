import type { VehicleCategory } from '@rentflow/shared';
import type { RentflowClient } from '../client.js';
import type { CategorySave, CategoryWrite } from './interface.js';

export function listCategories(
  client: RentflowClient,
): Promise<VehicleCategory[]> {
  return client.request<VehicleCategory[]>('/api/v1/vehicle-categories');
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
