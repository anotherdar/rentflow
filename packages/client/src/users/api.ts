import type { Page, PublicUser } from '@rentflow/shared';
import {
  formBody,
  queryString,
  type RentflowClient,
  type UploadFile,
} from '../client.js';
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

export function createUser(
  client: RentflowClient,
  body: UserCreate,
  document?: UploadFile | null,
): Promise<PublicUser> {
  if (!body.password) throw new Error('Password is required');
  if (!document) {
    return client.request<PublicUser>('/api/v1/users', {
      method: 'POST',
      body,
    });
  }
  return client.sendForm<PublicUser>(
    '/api/v1/users',
    'POST',
    formBody(body, { key: 'document', file: document }),
  );
}

export function updateUser(
  client: RentflowClient,
  id: string,
  body: UserUpdate,
  document?: UploadFile | null,
): Promise<PublicUser> {
  const path = `/api/v1/users/${encodeURIComponent(id)}`;
  if (!document) {
    return client.request<PublicUser>(path, { method: 'PATCH', body });
  }
  return client.sendForm<PublicUser>(
    path,
    'PATCH',
    formBody(body, { key: 'document', file: document }),
  );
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

export function uploadMyDocument(
  client: RentflowClient,
  document: UploadFile,
): Promise<PublicUser> {
  return client.sendForm<PublicUser>(
    '/api/v1/users/me/document',
    'POST',
    formBody({}, { key: 'document', file: document }),
  );
}

export function fetchUserDocument(
  client: RentflowClient,
  id: string,
): Promise<Blob> {
  return client.fetchBlob(`/api/v1/users/${encodeURIComponent(id)}/document`);
}
