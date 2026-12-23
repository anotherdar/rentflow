import { users } from '@rentflow/database';
import type { UserRole } from '@rentflow/shared';
import { eq } from 'drizzle-orm';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from '../errors.js';

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { sub: string; role: UserRole; tv: number };
    user: { sub: string; role: UserRole; tv: number };
  }
}

function unauthorized(): never {
  throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
}

export async function authenticate(
  request: FastifyRequest,
  _reply: FastifyReply,
): Promise<void> {
  await request.jwtVerify();
  const tokenVersion = request.user.tv ?? 0;
  const [user] = await request.server.db
    .select({
      id: users.id,
      role: users.role,
      email: users.email,
      tokenVersion: users.tokenVersion,
    })
    .from(users)
    .where(eq(users.id, request.user.sub))
    .limit(1);
  if (
    !user ||
    user.tokenVersion !== tokenVersion ||
    user.email.endsWith('@rentflow.invalid')
  ) {
    unauthorized();
  }
  request.user = { sub: user.id, role: user.role, tv: user.tokenVersion };
}

export async function authenticateOptional(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  if (!request.headers.authorization) return;
  await authenticate(request, reply);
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
