import type { AuthResult } from '@rentflow/shared';
import type { RentflowClient } from '../client.js';
import type { LoginBody } from './interface.js';

export function login(
  client: RentflowClient,
  body: LoginBody,
): Promise<AuthResult> {
  return client.publicRequest<AuthResult>('/api/v1/auth/login', {
    method: 'POST',
    body,
  });
}
