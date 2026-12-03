import type { UserRole } from '@rentflow/shared';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from '../errors.js';

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { sub: string; role: UserRole };
    user: { sub: string; role: UserRole };
  }
}

export async function authenticate(
  request: FastifyRequest,
  _reply: FastifyReply,
): Promise<void> {
  await request.jwtVerify();
}

export function requireRoles(...roles: UserRole[]) {
  return async function authorize(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    await authenticate(request, reply);
    if (!roles.includes(request.user.role)) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'You do not have access to this resource',
      );
    }
  };
}
