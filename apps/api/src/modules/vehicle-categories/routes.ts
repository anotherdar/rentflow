import { Type } from '@sinclair/typebox';
import { listBody, pageQueryFields, readPage } from '../../pagination.js';
import type { AppInstance } from '../../types.js';
import { requireRoles } from '../../plugins/auth.js';
import { IdParamsSchema } from '../../schemas.js';
import {
  ActiveVehicleCategorySchema,
  CreateVehicleCategoryBodySchema,
  UpdateVehicleCategoryBodySchema,
  VehicleCategorySchema,
} from './schemas.js';
import {
  createVehicleCategory,
  deleteVehicleCategory,
  listActiveVehicleCategories,
  listVehicleCategories,
  updateVehicleCategory,
} from './service.js';

export function registerVehicleCategoryRoutes(app: AppInstance): void {
  app.get(
    '/vehicle-categories/active',
    {
      schema: {
        tags: ['vehicle-categories'],
        response: { 200: Type.Array(ActiveVehicleCategorySchema) },
      },
    },
    async () => listActiveVehicleCategories(app.db),
  );

  app.get(
    '/vehicle-categories',
    {
      preHandler: requireRoles('ADMIN'),
      schema: {
        tags: ['vehicle-categories'],
        security: [{ bearerAuth: [] }],
        querystring: Type.Object(pageQueryFields, {
          additionalProperties: false,
        }),
        response: { 200: listBody(VehicleCategorySchema) },
      },
    },
    async (request) => listVehicleCategories(app.db, readPage(request.query)),
  );

  app.post(
    '/vehicle-categories',
    {
      preHandler: requireRoles('ADMIN'),
      schema: {
        tags: ['vehicle-categories'],
        security: [{ bearerAuth: [] }],
        body: CreateVehicleCategoryBodySchema,
        response: { 201: VehicleCategorySchema },
      },
    },
    async (request, reply) => {
      const created = await createVehicleCategory(app.db, request.body);
      return reply.code(201).send(created);
    },
  );

  app.patch(
    '/vehicle-categories/:id',
    {
      preHandler: requireRoles('ADMIN'),
      schema: {
        tags: ['vehicle-categories'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        body: UpdateVehicleCategoryBodySchema,
        response: { 200: VehicleCategorySchema },
      },
    },
    async (request) =>
      updateVehicleCategory(app.db, request.params.id, request.body),
  );

  app.delete(
    '/vehicle-categories/:id',
    {
      preHandler: requireRoles('ADMIN'),
      schema: {
        tags: ['vehicle-categories'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
      },
    },
    async (request, reply) => {
      await deleteVehicleCategory(app.db, request.params.id);
      return reply.code(204).send();
    },
  );
}
