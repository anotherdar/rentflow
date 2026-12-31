import { users } from '@rentflow/database';
import { Type } from '@sinclair/typebox';
import { eq } from 'drizzle-orm';
import {
  listBody,
  pageQueryFields,
  readPage,
} from '../../pagination.js';
import type { AppInstance } from '../../types.js';
import { AppError } from '../../errors.js';
import { findStoredImage, removeStoredImage } from '../media/storage.js';
import {
  authenticate,
  officeAgencyId,
  requireOffice,
  requireRoles,
} from '../../plugins/auth.js';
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
  clientRentedFromAgency,
  closeClientAccount,
  createManagedUser,
  deleteManagedUser,
  getOfficeUser,
  listAgencyClients,
  listStaff,
  updateManagedUser,
  type ManagedUserInput,
} from './service.js';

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
    async (request) => {
      const [user] = await app.db
        .select()
        .from(users)
        .where(eq(users.id, request.user.sub))
        .limit(1);
      if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
      return toPublicUser(user);
    },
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
      const office = request.user.role === 'AGENCY' || request.user.role === 'STAFF';
      const allowedOffice =
        office &&
        request.user.agencyId !== null &&
        user?.role === 'CLIENT' &&
        (await clientRentedFromAgency(
          app.db,
          user.id,
          request.user.agencyId,
        ));
      if (
        !user?.documentUrl ||
        (request.user.sub !== user.id && !allowedOffice)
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
      preHandler: requireOffice(),
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
        querystring: Type.Object(pageQueryFields, {
          additionalProperties: false,
        }),
        response: { 200: listBody(PublicUserSchema) },
      },
    },
    async (request) =>
      listStaff(app.db, officeAgencyId(request), readPage(request.query)),
  );

  app.get(
    '/clients',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
        querystring: Type.Object(pageQueryFields, {
          additionalProperties: false,
        }),
        response: { 200: listBody(PublicUserSchema) },
      },
    },
    async (request) =>
      listAgencyClients(
        app.db,
        officeAgencyId(request),
        readPage(request.query),
      ),
  );

  app.get(
    '/users/:id',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: PublicUserSchema },
      },
    },
    async (request) =>
      getOfficeUser(app.db, officeAgencyId(request), request.params.id),
  );

  app.post(
    '/users',
    {
      preHandler: requireOffice(),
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
        officeAgencyId(request),
        request.body as ManagedUserInput,
      );
      return reply.code(201).send(user);
    },
  );

  app.patch(
    '/users/:id',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        body: UpdateUserBodySchema,
        response: { 200: PublicUserSchema },
      },
    },
    async (request) =>
      updateManagedUser(
        app.db,
        officeAgencyId(request),
        request.params.id,
        request.body,
      ),
  );

  app.delete(
    '/users/:id',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['users'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
      },
    },
    async (request, reply) => {
      await deleteManagedUser(
        app.db,
        officeAgencyId(request),
        request.params.id,
        request.user.sub,
      );
      await removeStoredImage(app.objectStore, 'documents', request.params.id);
      return reply.code(204).send();
    },
  );
}
