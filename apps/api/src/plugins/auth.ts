import { users } from '@rentflow/database';
import type { UserRole } from '@rentflow/shared';
import { eq } from 'drizzle-orm';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from '../errors.js';
import { assertOfficeOpen } from '../modules/billing/service.js';

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { sub: string; role: UserRole; tv: number };
    user: {
      sub: string;
      role: UserRole;
      tv: number;
      agencyId: string | null;
    };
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
      agencyId: users.agencyId,
      suspendedAt: users.suspendedAt,
    })
    .from(users)
    .where(eq(users.id, request.user.sub))
    .limit(1);
  if (
    !user ||
    user.tokenVersion !== tokenVersion ||
    user.email.endsWith('@rentflow.invalid') ||
    user.suspendedAt
  ) {
    unauthorized();
  }
  request.user = {
    sub: user.id,
    role: user.role,
    tv: user.tokenVersion,
    agencyId: user.agencyId,
  };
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

export function requireOffice(options?: { allowPastDue?: boolean }) {
  return async function authorize(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    await authenticate(request, reply);
    if (!isOfficeRequest(request)) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'You do not have access to this resource',
      );
    }
    if (!options?.allowPastDue && request.user.agencyId) {
      await assertOfficeOpen(request.server.db, request.user.agencyId);
    }
  };
}

export async function assertOfficeRequestOpen(
  request: FastifyRequest,
): Promise<void> {
  if (!isOfficeRequest(request) || !request.user.agencyId) return;
  await assertOfficeOpen(request.server.db, request.user.agencyId);
}

export function isOfficeRequest(request: FastifyRequest): boolean {
  return (
    Boolean(request.user.agencyId) &&
    (request.user.role === 'AGENCY' || request.user.role === 'STAFF')
  );
}

export function isOwnerRequest(request: FastifyRequest): boolean {
  return (
    request.user.role === 'OWNER' ||
    (request.user.role === 'STAFF' && request.user.agencyId === null)
  );
}

export function requireOwner() {
  return async function authorize(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    await authenticate(request, reply);
    if (!isOwnerRequest(request)) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'You do not have access to this resource',
      );
    }
  };
}

export function officeAgencyId(request: FastifyRequest): string {
  if (!request.user.agencyId) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'You do not have access to this resource',
    );
  }
  return request.user.agencyId;
}
