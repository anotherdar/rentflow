import { users, type RentFlowDatabase } from '@rentflow/database';
import type { Page, PublicUser, UserRole } from '@rentflow/shared';
import { Type } from '@sinclair/typebox';
import { Value } from '@sinclair/typebox/value';
import { desc, eq, sql } from 'drizzle-orm';
import {
  listBody,
  pageQueryFields,
  pageResult,
  readPage,
  rowTotal,
  type PageBounds,
} from '../../pagination.js';
import type { FastifyRequest } from 'fastify';
import type { AppInstance } from '../../types.js';
import { AppError } from '../../errors.js';
import {
  findStoredImage,
  removeStoredImage,
  writeStoredImage,
} from '../media/storage.js';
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

async function readDocument(request: FastifyRequest) {
  if (!request.isMultipart()) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Expected multipart form data');
  }

  let document: Buffer | null = null;
  for await (const part of request.parts()) {
    if (part.type !== 'file') continue;
    const buffer = await part.toBuffer();
    if (part.fieldname !== 'document') continue;
    document = buffer;
  }

  if (!document) {
    throw new AppError(400, 'VALIDATION_ERROR', 'document file is required');
  }

  return document;
}

const roles = new Set<UserRole>(['CLIENT', 'ADMIN']);

async function readUserForm(request: FastifyRequest) {
  const fields = new Map<string, string>();
  let document: Buffer | null = null;

  for await (const part of request.parts()) {
    if (part.type === 'file') {
      const buffer = await part.toBuffer();
      if (part.fieldname === 'document') document = buffer;
      continue;
    }
    fields.set(part.fieldname, String(part.value).trim());
  }

  const role = fields.get('role');
  if (!role || !roles.has(role as UserRole)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'User data is invalid');
  }

  return {
    fullName: fields.get('fullName') ?? '',
    email: fields.get('email') ?? '',
    password: fields.get('password') ?? '',
    phone: fields.has('phone') ? fields.get('phone') || null : undefined,
    role: role as UserRole,
    document,
  };
}

async function storeDocument(
  app: AppInstance,
  id: string,
  document: Buffer,
): Promise<PublicUser> {
  await writeStoredImage(app.objectStore, 'documents', id, document);
  return updateManagedUser(app.db, id, {
    documentUrl: `/api/v1/users/${id}/document`,
  });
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

  app.post(
    '/users/me/document',
    {
      preHandler: authenticate,
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
        consumes: ['multipart/form-data'],
        description: 'Multipart field: document (PNG, JPEG, or WEBP).',
        response: { 200: PublicUserSchema },
      },
    },
    async (request) => {
      const document = await readDocument(request);
      const id = request.user.sub;
      await writeStoredImage(app.objectStore, 'documents', id, document);
      const [updated] = await app.db
        .update(users)
        .set({ documentUrl: `/api/v1/users/${id}/document` })
        .where(eq(users.id, id))
        .returning();
      if (!updated) throw new AppError(404, 'NOT_FOUND', 'User not found');
      return toPublicUser(updated);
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
        description:
          'JSON body, or multipart fields plus an optional document file (PNG, JPEG, or WEBP).',
        response: { 201: PublicUserSchema },
      },
    },
    async (request, reply) => {
      if (request.isMultipart()) {
        const form = await readUserForm(request);
        const created = await createManagedUser(app.db, form);
        if (!form.document) return reply.code(201).send(created);
        try {
          const user = await storeDocument(app, created.id, form.document);
          return reply.code(201).send(user);
        } catch (error) {
          await deleteManagedUser(app.db, created.id, request.user.sub);
          throw error;
        }
      }

      if (!Value.Check(CreateUserBodySchema, request.body)) {
        throw new AppError(400, 'VALIDATION_ERROR', 'User data is invalid');
      }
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
        description:
          'JSON body, or multipart fields plus an optional document file (PNG, JPEG, or WEBP). Leave password blank to keep the current one.',
        response: { 200: PublicUserSchema },
      },
    },
    async (request) => {
      if (!request.isMultipart()) {
        if (!Value.Check(UpdateUserBodySchema, request.body)) {
          throw new AppError(400, 'VALIDATION_ERROR', 'User data is invalid');
        }
        return updateManagedUser(app.db, request.params.id, request.body);
      }

      const form = await readUserForm(request);
      await getUser(app.db, request.params.id);
      if (form.document) {
        await writeStoredImage(
          app.objectStore,
          'documents',
          request.params.id,
          form.document,
        );
      }
      return updateManagedUser(app.db, request.params.id, {
        fullName: form.fullName,
        email: form.email,
        password: form.password || undefined,
        phone: form.phone,
        role: form.role,
        documentUrl: form.document
          ? `/api/v1/users/${request.params.id}/document`
          : undefined,
      });
    },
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
