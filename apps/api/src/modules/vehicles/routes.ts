import { Type, type Static } from '@sinclair/typebox';
import { Value } from '@sinclair/typebox/value';
import {
  currencies,
  type Currency,
  type VehicleStatus,
} from '@rentflow/shared';
import type { FastifyRequest } from 'fastify';
import type { AppInstance } from '../../types.js';
import { AppError } from '../../errors.js';
import {
  findStoredImage,
  removeStoredImage,
  writeStoredImage,
} from '../media/storage.js';
import {
  authenticateOptional,
  officeAgencyId,
  requireOffice,
} from '../../plugins/auth.js';
import { listBody, readPage } from '../../pagination.js';
import { IdParamsSchema } from '../../schemas.js';
import {
  CreateVehicleBodySchema,
  UpdateVehicleBodySchema,
  PublicVehicleSchema,
  VehicleCatalogPageSchema,
  VehicleCatalogQuerySchema,
  VehicleListQuerySchema,
  VehicleSchema,
} from './schemas.js';
import {
  createVehicle,
  deleteVehicle,
  getVehicle,
  getVehicleAgency,
  listVehicleCatalog,
  listVehicles,
  updateVehicle,
} from './service.js';

const vehicleStatuses = new Set<VehicleStatus>([
  'AVAILABLE',
  'RENTED',
  'INSPECTION',
  'CLEANING',
  'MAINTENANCE',
]);

async function readVehicleForm(request: FastifyRequest) {
  const fields = new Map<string, string>();
  let image: Buffer | null = null;

  for await (const part of request.parts()) {
    if (part.type === 'file') {
      const buffer = await part.toBuffer();
      if (part.fieldname === 'image') image = buffer;
      continue;
    }
    fields.set(part.fieldname, String(part.value).trim());
  }

  const year = Number(fields.get('year'));
  const dailyRate = Number(fields.get('dailyRate'));
  const status = fields.get('status');
  const categoryId = fields.get('categoryId');
  const currency = fields.get('currency');
  if (
    !fields.get('licensePlate') ||
    !fields.get('brand') ||
    !fields.get('model') ||
    !Number.isInteger(year) ||
    !Number.isInteger(dailyRate) ||
    (status !== undefined && !vehicleStatuses.has(status as VehicleStatus)) ||
    categoryId === '' ||
    !currencies.includes(currency as Currency)
  ) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Vehicle data is invalid');
  }

  return {
    licensePlate: fields.get('licensePlate') ?? '',
    brand: fields.get('brand') ?? '',
    model: fields.get('model') ?? '',
    year,
    dailyRate,
    currency: currency as Currency,
    status: status as VehicleStatus | undefined,
    categoryId,
    imageUrl: fields.get('imageUrl') || null,
    image,
  };
}

function readVehicleJson(
  body: unknown,
): Static<typeof CreateVehicleBodySchema> {
  if (!Value.Check(CreateVehicleBodySchema, body)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Vehicle data is invalid');
  }
  return body;
}

function storedVehicleImageUrl(id: string): string {
  return `/api/v1/vehicles/${id}/image?v=${Date.now()}`;
}

export function registerVehicleRoutes(app: AppInstance): void {
  app.get(
    '/vehicles',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['vehicles'],
        security: [{ bearerAuth: [] }],
        querystring: VehicleListQuerySchema,
        response: { 200: listBody(VehicleSchema) },
      },
    },
    async (request) =>
      listVehicles(
        app.db,
        officeAgencyId(request),
        request.query.status,
        readPage(request.query),
      ),
  );

  app.get(
    '/vehicles/catalog',
    {
      schema: {
        tags: ['vehicles'],
        querystring: VehicleCatalogQuerySchema,
        response: { 200: VehicleCatalogPageSchema },
      },
    },
    async (request) => listVehicleCatalog(app.db, request.query),
  );

  app.get(
    '/vehicles/:id',
    {
      preHandler: authenticateOptional,
      schema: {
        tags: ['vehicles'],
        params: IdParamsSchema,
        response: {
          200: Type.Union([VehicleSchema, PublicVehicleSchema]),
        },
      },
    },
    async (request) => {
      const vehicle = await getVehicle(app.db, request.params.id);
      if (!request.headers.authorization) {
        const agency = await getVehicleAgency(app.db, vehicle.id);
        return {
          id: vehicle.id,
          brand: vehicle.brand,
          model: vehicle.model,
          year: vehicle.year,
          imageUrl: vehicle.imageUrl,
          agencyId: agency.agencyId,
          agencySlug: agency.agencySlug,
          agencyName: agency.agencyName,
        };
      }
      if (
        request.user.agencyId &&
        request.user.agencyId !== vehicle.agencyId
      ) {
        throw new AppError(404, 'NOT_FOUND', 'Vehicle not found');
      }
      return vehicle;
    },
  );

  app.post(
    '/vehicles',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['vehicles'],
        security: [{ bearerAuth: [] }],
        description:
          'JSON body, or multipart fields plus an optional image file (PNG, JPEG, or WEBP). A file is stored and returned as imageUrl.',
        response: { 201: VehicleSchema },
      },
    },
    async (request, reply) => {
      const agencyId = officeAgencyId(request);
      if (request.isMultipart()) {
        const form = await readVehicleForm(request);
        const created = await createVehicle(app.db, agencyId, {
          ...form,
          imageUrl: form.image ? null : form.imageUrl,
        });
        if (!form.image) return reply.code(201).send(created);

        try {
          await writeStoredImage(
            app.objectStore,
            'vehicles',
            created.id,
            form.image,
          );
        } catch (error) {
          await deleteVehicle(app.db, agencyId, created.id);
          await removeStoredImage(app.objectStore, 'vehicles', created.id);
          throw error;
        }

        const vehicle = await updateVehicle(
          app.db,
          app.objectStore,
          agencyId,
          created.id,
          {
            imageUrl: storedVehicleImageUrl(created.id),
          },
        );
        return reply.code(201).send(vehicle);
      }

      const vehicle = await createVehicle(
        app.db,
        agencyId,
        readVehicleJson(request.body),
      );
      return reply.code(201).send(vehicle);
    },
  );

  app.get(
    '/vehicles/:id/image',
    {
      schema: {
        tags: ['vehicles'],
        params: IdParamsSchema,
      },
    },
    async (request, reply) => {
      await getVehicle(app.db, request.params.id);
      const image = await findStoredImage(
        app.objectStore,
        'vehicles',
        request.params.id,
      );
      if (!image) throw new AppError(404, 'NOT_FOUND', 'Image not found');
      return reply
        .header('cache-control', 'public, max-age=86400')
        .type(image.mime)
        .send(image.body);
    },
  );

  app.patch(
    '/vehicles/:id',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['vehicles'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        description:
          'JSON body, or multipart fields plus an optional image file (PNG, JPEG, or WEBP).',
        response: { 200: VehicleSchema },
      },
    },
    async (request) => {
      const agencyId = officeAgencyId(request);
      if (!request.isMultipart()) {
        if (!Value.Check(UpdateVehicleBodySchema, request.body)) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'Vehicle data is invalid',
          );
        }
        return updateVehicle(
          app.db,
          app.objectStore,
          agencyId,
          request.params.id,
          request.body,
        );
      }

      const form = await readVehicleForm(request);
      await getVehicle(app.db, request.params.id, agencyId);
      if (form.image) {
        await writeStoredImage(
          app.objectStore,
          'vehicles',
          request.params.id,
          form.image,
        );
      }

      return updateVehicle(
        app.db,
        app.objectStore,
        agencyId,
        request.params.id,
        {
          licensePlate: form.licensePlate,
          brand: form.brand,
          model: form.model,
          year: form.year,
          dailyRate: form.dailyRate,
          currency: form.currency,
          status: form.status,
          categoryId: form.categoryId,
          imageUrl: form.image
            ? storedVehicleImageUrl(request.params.id)
            : form.imageUrl,
        },
      );
    },
  );

  app.delete(
    '/vehicles/:id',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['vehicles'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
      },
    },
    async (request, reply) => {
      await deleteVehicle(app.db, officeAgencyId(request), request.params.id);
      await removeStoredImage(app.objectStore, 'vehicles', request.params.id);
      return reply.code(204).send();
    },
  );
}
