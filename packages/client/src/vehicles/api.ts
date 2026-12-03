import type { Vehicle, VehicleStatus } from '@rentflow/shared';
import {
  formBody,
  queryString,
  type RentflowClient,
  type UploadFile,
} from '../client.js';
import type { VehicleCreate, VehicleWrite } from './interface.js';

export function listVehicles(
  client: RentflowClient,
  status?: VehicleStatus,
): Promise<Vehicle[]> {
  return client.request<Vehicle[]>(
    `/api/v1/vehicles${queryString({ status })}`,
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
