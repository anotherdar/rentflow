import type { AuthResult } from '@rentflow/shared';
import type { RentflowClient } from '../client.js';
import type { RegisterAgencyBody } from '../agencies/interface.js';
import type { LoginBody, RegisterBody } from './interface.js';

export function register(
  client: RentflowClient,
  body: RegisterBody,
): Promise<AuthResult> {
  return client.publicRequest<AuthResult>('/api/v1/auth/register', {
    method: 'POST',
    body,
  });
}

export function registerAgency(
  client: RentflowClient,
  body: RegisterAgencyBody,
): Promise<AuthResult> {
  return client.publicRequest<AuthResult>('/api/v1/auth/register-agency', {
    method: 'POST',
    body,
  });
}

export function login(
  client: RentflowClient,
  body: LoginBody,
): Promise<AuthResult> {
  return client.publicRequest<AuthResult>('/api/v1/auth/login', {
    method: 'POST',
    body,
  });
}

export function logout(client: RentflowClient): Promise<void> {
  return client.requestVoid('/api/v1/auth/logout', { method: 'POST' }, 'keep');
}
