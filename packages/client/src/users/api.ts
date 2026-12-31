import type { Page, PublicUser } from '@rentflow/shared';
import { queryString, type RentflowClient } from '../client.js';
import type {
  PasswordChange,
  ProfileUpdate,
  UserCreate,
  UserUpdate,
} from './interface.js';

export function currentUser(client: RentflowClient): Promise<PublicUser> {
  return client.request<PublicUser>('/api/v1/users/me');
}

export function updateProfile(
  client: RentflowClient,
  body: ProfileUpdate,
): Promise<PublicUser> {
  return client.request<PublicUser>('/api/v1/users/me', {
    method: 'PATCH',
    body,
  });
}

export function changePassword(
  client: RentflowClient,
  body: PasswordChange,
): Promise<{ accessToken: string }> {
  return client.request<{ accessToken: string }>('/api/v1/users/me/password', {
    method: 'PATCH',
    body,
  });
}

export function listUsers(client: RentflowClient): Promise<PublicUser[]>;
export function listUsers(
  client: RentflowClient,
  query:
    { page: number; pageSize?: number } | { page?: number; pageSize: number },
): Promise<Page<PublicUser>>;
export function listUsers(
  client: RentflowClient,
  query?: { page?: number; pageSize?: number },
): Promise<PublicUser[] | Page<PublicUser>> {
  return client.request<PublicUser[] | Page<PublicUser>>(
    `/api/v1/users${queryString({
      page: query?.page === undefined ? undefined : String(query.page),
      pageSize:
        query?.pageSize === undefined ? undefined : String(query.pageSize),
    })}`,
  );
}

export function listClients(client: RentflowClient): Promise<PublicUser[]>;
export function listClients(
  client: RentflowClient,
  query:
    { page: number; pageSize?: number } | { page?: number; pageSize: number },
): Promise<Page<PublicUser>>;
export function listClients(
  client: RentflowClient,
  query?: { page?: number; pageSize?: number },
): Promise<PublicUser[] | Page<PublicUser>> {
  return client.request<PublicUser[] | Page<PublicUser>>(
    `/api/v1/clients${queryString({
      page: query?.page === undefined ? undefined : String(query.page),
      pageSize:
        query?.pageSize === undefined ? undefined : String(query.pageSize),
    })}`,
  );
}

export function createUser(
  client: RentflowClient,
  body: UserCreate,
): Promise<PublicUser> {
  if (!body.password) throw new Error('Password is required');
  return client.request<PublicUser>('/api/v1/users', {
    method: 'POST',
    body,
  });
}

export function updateUser(
  client: RentflowClient,
  id: string,
  body: UserUpdate,
): Promise<PublicUser> {
  return client.request<PublicUser>(`/api/v1/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body,
  });
}

export function deleteUser(client: RentflowClient, id: string): Promise<void> {
  return client.requestVoid(
    `/api/v1/users/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    'clear',
  );
}

export function closeAccount(client: RentflowClient): Promise<void> {
  return client.requestVoid('/api/v1/users/me', { method: 'DELETE' }, 'keep');
}

export function fetchUserDocument(
  client: RentflowClient,
  id: string,
): Promise<Blob> {
  return client.fetchBlob(`/api/v1/users/${encodeURIComponent(id)}/document`);
}
