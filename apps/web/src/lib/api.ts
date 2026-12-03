import type {
  ApiErrorBody,
  AuthResult,
  Contract,
  ContractSummary,
  PublicUser,
  Reservation,
  ReservationStatus,
  UserRole,
  Vehicle,
  VehicleCategory,
  VehicleCategoryStatus,
  VehicleStatus,
} from '@rentflow/shared';
import { translateApiMessage } from '@/i18n/message.js';
import { clearSession, getAccessToken } from './session.js';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export type VehicleWrite = Pick<
  Vehicle,
  | 'licensePlate'
  | 'brand'
  | 'model'
  | 'year'
  | 'dailyRate'
  | 'currency'
  | 'status'
  | 'categoryId'
  | 'imageUrl'
>;

type RequestOptions = {
  method?: string;
  body?: unknown;
  auth?: boolean;
  invalidateSession?: boolean;
};

let onUnauthorized = () => {
  clearSession();
};

export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return translateApiMessage(error.message);
  if (error instanceof Error && error.message) {
    return translateApiMessage(error.message);
  }
  return translateApiMessage('Something went wrong');
}

function apiUrl(): string {
  return import.meta.env.VITE_API_URL || 'http://localhost:3001';
}

export function mediaUrl(url: string | null): string | null {
  if (!url) return null;
  if (url.startsWith('/')) return `${apiUrl()}${url}`;
  return url;
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function errorFrom(response: Response, payload: unknown): ApiError {
  const body = payload as ApiErrorBody | null;
  return new ApiError(
    response.status,
    body?.error?.code ?? 'REQUEST_FAILED',
    body?.error?.message ?? 'Request failed',
  );
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers = new Headers();
  const token = options.auth === false ? null : getAccessToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let body: string | undefined;
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.body);
  }

  const response = await fetch(`${apiUrl()}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body,
  });

  if (response.status === 204) return undefined as T;

  const payload = await parseBody(response);
  if (!response.ok) {
    if (
      response.status === 401 &&
      token &&
      options.invalidateSession !== false
    ) {
      onUnauthorized();
    }
    throw errorFrom(response, payload);
  }

  return payload as T;
}

async function sendForm<T>(
  path: string,
  method: string,
  form: FormData,
): Promise<T> {
  const headers = new Headers();
  const token = getAccessToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${apiUrl()}${path}`, {
    method,
    headers,
    body: form,
  });
  const payload = await parseBody(response);
  if (!response.ok) {
    if (response.status === 401 && token) onUnauthorized();
    throw errorFrom(response, payload);
  }
  return payload as T;
}

function vehicleFormData(body: Partial<VehicleWrite>, image: File): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(body)) {
    if (value === undefined || value === null) continue;
    form.set(key, String(value));
  }
  form.set('image', image);
  return form;
}

async function fetchBlob(path: string): Promise<Blob> {
  const headers = new Headers();
  const token = getAccessToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${apiUrl()}${path}`, { headers });
  if (!response.ok) {
    const payload = await parseBody(response);
    if (response.status === 401 && token) onUnauthorized();
    throw errorFrom(response, payload);
  }
  return response.blob();
}

function userFormData(
  body: {
    fullName?: string;
    email?: string;
    phone?: string | null;
    role?: UserRole;
    password?: string;
  },
  document?: File | null,
): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(body)) {
    if (value === undefined || value === null) continue;
    form.set(key, value);
  }
  if (document) form.set('document', document);
  return form;
}

export async function fetchContractPdf(id: string): Promise<Blob> {
  const token = getAccessToken();
  const headers = new Headers();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(
    `${apiUrl()}/api/v1/contracts/${encodeURIComponent(id)}/pdf`,
    { headers },
  );
  if (!response.ok) {
    const payload = await parseBody(response);
    if (response.status === 401 && token) onUnauthorized();
    throw errorFrom(response, payload);
  }
  return response.blob();
}

function queryString(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

export const api = {
  login(body: { email: string; password: string }) {
    return request<AuthResult>('/api/v1/auth/login', {
      method: 'POST',
      body,
      auth: false,
    });
  },
  me() {
    return request<PublicUser>('/api/v1/users/me');
  },
  updateProfile(body: { fullName: string }) {
    return request<PublicUser>('/api/v1/users/me', {
      method: 'PATCH',
      body,
    });
  },
  changePassword(body: { currentPassword: string; newPassword: string }) {
    return request<void>('/api/v1/users/me/password', {
      method: 'PATCH',
      body,
      invalidateSession: false,
    });
  },
  vehicleCategories() {
    return request<VehicleCategory[]>('/api/v1/vehicle-categories');
  },
  createVehicleCategory(body: {
    name: string;
    description: string;
    status: VehicleCategoryStatus;
  }) {
    return request<VehicleCategory>('/api/v1/vehicle-categories', {
      method: 'POST',
      body,
    });
  },
  updateVehicleCategory(
    id: string,
    body: {
      name: string;
      description: string;
      status: VehicleCategoryStatus;
    },
  ) {
    return request<VehicleCategory>(
      `/api/v1/vehicle-categories/${encodeURIComponent(id)}`,
      { method: 'PATCH', body },
    );
  },
  deleteVehicleCategory(id: string) {
    return request<void>(
      `/api/v1/vehicle-categories/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    );
  },
  vehicles(status?: VehicleStatus) {
    return request<Vehicle[]>(`/api/v1/vehicles${queryString({ status })}`);
  },
  createVehicle(
    body: Omit<VehicleWrite, 'imageUrl'> & { imageUrl?: string | null },
    image?: File | null,
  ) {
    if (!image) {
      return request<Vehicle>('/api/v1/vehicles', { method: 'POST', body });
    }
    return sendForm<Vehicle>(
      '/api/v1/vehicles',
      'POST',
      vehicleFormData(body, image),
    );
  },
  updateVehicle(id: string, body: Partial<VehicleWrite>, image?: File | null) {
    const path = `/api/v1/vehicles/${encodeURIComponent(id)}`;
    if (!image) return request<Vehicle>(path, { method: 'PATCH', body });
    return sendForm<Vehicle>(path, 'PATCH', vehicleFormData(body, image));
  },
  deleteVehicle(id: string) {
    return request<void>(`/api/v1/vehicles/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
  reservations(filter?: { status?: ReservationStatus; userId?: string }) {
    return request<Reservation[]>(
      `/api/v1/reservations${queryString({
        status: filter?.status,
        userId: filter?.userId,
      })}`,
    );
  },
  approveReservation(id: string) {
    return request<Reservation>(
      `/api/v1/reservations/${encodeURIComponent(id)}/approve`,
      { method: 'POST' },
    );
  },
  rejectReservation(id: string) {
    return request<Reservation>(
      `/api/v1/reservations/${encodeURIComponent(id)}/reject`,
      { method: 'POST' },
    );
  },
  setReservationStatus(
    id: string,
    status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED',
  ) {
    return request<Reservation>(
      `/api/v1/reservations/${encodeURIComponent(id)}/status`,
      { method: 'PATCH', body: { status } },
    );
  },
  users() {
    return request<PublicUser[]>('/api/v1/users');
  },
  createUser(
    body: {
      fullName: string;
      email: string;
      password: string;
      phone?: string | null;
      role: UserRole;
    },
    document?: File | null,
  ) {
    if (!document) {
      return request<PublicUser>('/api/v1/users', { method: 'POST', body });
    }
    return sendForm<PublicUser>(
      '/api/v1/users',
      'POST',
      userFormData(body, document),
    );
  },
  updateUser(
    id: string,
    body: {
      fullName?: string;
      email?: string;
      password?: string;
      phone?: string | null;
      role?: UserRole;
    },
    document?: File | null,
  ) {
    const path = `/api/v1/users/${encodeURIComponent(id)}`;
    if (!document) return request<PublicUser>(path, { method: 'PATCH', body });
    return sendForm<PublicUser>(path, 'PATCH', userFormData(body, document));
  },
  deleteUser(id: string) {
    return request<void>(`/api/v1/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
  userDocument(id: string) {
    return fetchBlob(`/api/v1/users/${encodeURIComponent(id)}/document`);
  },
  contracts() {
    return request<ContractSummary[]>('/api/v1/contracts');
  },
  contract(id: string) {
    return request<Contract>(`/api/v1/contracts/${encodeURIComponent(id)}`);
  },
};
