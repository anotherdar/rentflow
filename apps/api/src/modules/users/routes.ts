import { users, type RentFlowDatabase } from '@rentflow/database';
import type { Page, PublicUser } from '@rentflow/shared';
import { Type } from '@sinclair/typebox';
import { desc, eq, sql } from 'drizzle-orm';
import {
  listBody,
  pageQueryFields,
  pageResult,
  readPage,
  rowTotal,
  type PageBounds,
} from '../../pagination.js';
import type { AppInstance } from '../../types.js';
import { AppError } from '../../errors.js';
import { findStoredImage, removeStoredImage } from '../media/storage.js';
import { authenticate, requireRoles } from '../../plugins/auth.js';
import {
  ChangePasswordBodySchema,
  ChangePasswordResponseSchema,
  UpdateProfileBodySchema,
} from '../auth/schemas.js';
import {
  bumpTokenVersion,
  changePassword,
  toPublicUser,
  updateProfile,
} from '../auth/service.js';
import { IdParamsSchema, PublicUserSchema } from '../../schemas.js';
import { CreateUserBodySchema, UpdateUserBodySchema } from './schemas.js';
import {
  closeClientAccount,
  createManagedUser,
  deleteManagedUser,
  updateManagedUser,
  type ManagedUserInput,
} from './service.js';

async function listUsers(
  db: RentFlowDatabase,
  page?: PageBounds,
): Promise<PublicUser[] | Page<PublicUser>> {
  if (!page) {
    const rows = await db.select().from(users).orderBy(desc(users.createdAt));
    return rows.map(toPublicUser);
  }

  const [counted] = await db
    .select({ total: sql<number>`cast(count(*) as integer)` })
    .from(users);
  if (!counted) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Could not count users');
  }
  const rows = await db
    .select()
    .from(users)
    .orderBy(desc(users.createdAt))
    .limit(page.pageSize)
    .offset((page.page - 1) * page.pageSize);
  return pageResult(rows.map(toPublicUser), page, rowTotal(counted.total));
}

async function getUser(db: RentFlowDatabase, id: string): Promise<PublicUser> {
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
  return toPublicUser(user);
}

export function registerUserRoutes(app: AppInstance): void {
  app.get(
    '/users/me',
    {
      preHandler: authenticate,
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
        response: { 200: PublicUserSchema },
      },
    },
    async (request) => getUser(app.db, request.user.sub),
  );

  app.patch(
    '/users/me',
    {
      preHandler: authenticate,
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
        body: UpdateProfileBodySchema,
        response: { 200: PublicUserSchema },
      },
    },
    async (request) => updateProfile(app.db, request.user.sub, request.body),
  );

  app.patch(
    '/users/me/password',
    {
      preHandler: authenticate,
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
        body: ChangePasswordBodySchema,
        response: { 200: ChangePasswordResponseSchema },
      },
    },
    async (request) => {
      const user = await changePassword(app.db, request.user.sub, request.body);
      return {
        accessToken: app.jwt.sign({
          sub: user.id,
          role: user.role,
          tv: user.tokenVersion,
        }),
      };
    },
  );

  app.delete(
    '/users/me',
    {
      preHandler: requireRoles('CLIENT'),
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
      },
    },
    async (request, reply) => {
      await closeClientAccount(app.db, app.objectStore, request.user.sub);
      await bumpTokenVersion(app.db, request.user.sub);
      return reply.code(204).send();
    },
  );

  app.get(
    '/users/:id/document',
    {
      preHandler: authenticate,
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
      },
    },
    async (request, reply) => {
      const [user] = await app.db
        .select()
        .from(users)
        .where(eq(users.id, request.params.id))
        .limit(1);
      if (
        !user?.documentUrl ||
        (request.user.role !== 'ADMIN' && request.user.sub !== user.id)
      ) {
        throw new AppError(404, 'NOT_FOUND', 'Document not found');
      }

      const image = await findStoredImage(
        app.objectStore,
        'documents',
        user.id,
      );
      if (!image) throw new AppError(404, 'NOT_FOUND', 'Document not found');

      return reply
        .header('cache-control', 'private, no-store')
        .type(image.mime)
        .send(image.body);
    },
  );

  app.get(
    '/users',
    {
      preHandler: requireRoles('ADMIN'),
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
        querystring: Type.Object(pageQueryFields, {
          additionalProperties: false,
        }),
        response: { 200: listBody(PublicUserSchema) },
      },
    },
    async (request) => listUsers(app.db, readPage(request.query)),
  );

  app.get(
    '/users/:id',
    {
      preHandler: requireRoles('ADMIN'),
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: PublicUserSchema },
      },
    },
    async (request) => getUser(app.db, request.params.id),
  );

  app.post(
    '/users',
    {
      preHandler: requireRoles('ADMIN'),
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
        body: CreateUserBodySchema,
        response: { 201: PublicUserSchema },
      },
    },
    async (request, reply) => {
      const user = await createManagedUser(
        app.db,
        request.body as ManagedUserInput,
      );
      return reply.code(201).send(user);
    },
  );

  app.patch(
    '/users/:id',
    {
      preHandler: requireRoles('ADMIN'),
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        body: UpdateUserBodySchema,
        response: { 200: PublicUserSchema },
      },
    },
    async (request) =>
      updateManagedUser(app.db, request.params.id, request.body),
  );

  app.delete(
    '/users/:id',
    {
      preHandler: requireRoles('ADMIN'),
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
      },
    },
    async (request, reply) => {
      await deleteManagedUser(app.db, request.params.id, request.user.sub);
      await removeStoredImage(app.objectStore, 'documents', request.params.id);
      return reply.code(204).send();
    },
  );
}
