import { createReadStream } from 'node:fs';
import { users, type RentFlowDatabase } from '@rentflow/database';
import type { PublicUser } from '@rentflow/shared';
import { desc, eq } from 'drizzle-orm';
import type { FastifyRequest } from 'fastify';
import type { AppInstance } from '../../types.js';
import { AppError } from '../../errors.js';
import { findStoredImage, writeStoredImage } from '../media/storage.js';
import { authenticate, requireRoles } from '../../plugins/auth.js';
import {
  ChangePasswordBodySchema,
  UpdateProfileBodySchema,
} from '../auth/schemas.js';
import {
  changePassword,
  toPublicUser,
  updateProfile,
} from '../auth/service.js';
import { IdParamsSchema, PublicUserSchema } from '../../schemas.js';
import { Type } from '@sinclair/typebox';

function listUsers(db: RentFlowDatabase): PublicUser[] {
  return db
    .select()
    .from(users)
    .orderBy(desc(users.createdAt))
    .all()
    .map(toPublicUser);
}

function getUser(db: RentFlowDatabase, id: string): PublicUser {
  const user = db.select().from(users).where(eq(users.id, id)).get();
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
  return toPublicUser(user);
}

async function readDocument(request: FastifyRequest) {
  if (!request.isMultipart()) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Expected multipart form data');
  }

  let document: { buffer: Buffer; mime: string } | null = null;
  for await (const part of request.parts()) {
    if (part.type !== 'file' || part.fieldname !== 'document') continue;
    document = { buffer: await part.toBuffer(), mime: part.mimetype };
  }

  if (!document) {
    throw new AppError(400, 'VALIDATION_ERROR', 'document file is required');
  }

  return document;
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
      },
    },
    async (request, reply) => {
      await changePassword(app.db, request.user.sub, request.body);
      return reply.code(204).send();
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
      await writeStoredImage(
        app.storageDir,
        'documents',
        id,
        document.buffer,
        document.mime,
      );
      const updated = app.db
        .update(users)
        .set({ documentUrl: `/api/v1/users/${id}/document` })
        .where(eq(users.id, id))
        .returning()
        .get();
      if (!updated) throw new AppError(404, 'NOT_FOUND', 'User not found');
      return toPublicUser(updated);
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
      const user = app.db
        .select()
        .from(users)
        .where(eq(users.id, request.params.id))
        .get();
      if (
        !user?.documentUrl ||
        (request.user.role !== 'ADMIN' && request.user.sub !== user.id)
      ) {
        throw new AppError(404, 'NOT_FOUND', 'Document not found');
      }

      const image = await findStoredImage(app.storageDir, 'documents', user.id);
      if (!image) throw new AppError(404, 'NOT_FOUND', 'Document not found');

      return reply.type(image.mime).send(createReadStream(image.filePath));
    },
  );

  app.get(
    '/users',
    {
      preHandler: requireRoles('ADMIN'),
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
        response: { 200: Type.Array(PublicUserSchema) },
      },
    },
    async () => listUsers(app.db),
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
}
