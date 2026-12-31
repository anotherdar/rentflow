import { Type } from '@sinclair/typebox';
import type { AppInstance } from '../../types.js';
import { officeAgencyId, requireOffice } from '../../plugins/auth.js';
import { IdParamsSchema, IsoDateSchema } from '../../schemas.js';
import {
  createDeal,
  deleteDeal,
  listDeals,
  updateDeal,
} from '../billing/service.js';

const DealSchema = Type.Object({
  id: Type.String(),
  agencyId: Type.String(),
  vehicleId: Type.String(),
  percentOff: Type.Integer(),
  startsAt: Type.String(),
  endsAt: Type.String(),
  createdAt: Type.String(),
});

const DealBodySchema = Type.Object(
  {
    vehicleId: Type.String({ minLength: 1 }),
    percentOff: Type.Integer({ minimum: 1, maximum: 90 }),
    startsAt: IsoDateSchema,
    endsAt: IsoDateSchema,
  },
  { additionalProperties: false },
);

const DealPatchSchema = Type.Object(
  {
    vehicleId: Type.Optional(Type.String({ minLength: 1 })),
    percentOff: Type.Optional(Type.Integer({ minimum: 1, maximum: 90 })),
    startsAt: Type.Optional(IsoDateSchema),
    endsAt: Type.Optional(IsoDateSchema),
  },
  { additionalProperties: false },
);

export function registerDealRoutes(app: AppInstance): void {
  app.get(
    '/deals',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['deals'],
        security: [{ bearerAuth: [] }],
        response: { 200: Type.Array(DealSchema) },
      },
    },
    async (request) => listDeals(app.db, officeAgencyId(request)),
  );

  app.post(
    '/deals',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['deals'],
        security: [{ bearerAuth: [] }],
        body: DealBodySchema,
        response: { 201: DealSchema },
      },
    },
    async (request, reply) => {
      const deal = await createDeal(
        app.db,
        officeAgencyId(request),
        request.body,
      );
      return reply.code(201).send(deal);
    },
  );

  app.patch(
    '/deals/:id',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['deals'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        body: DealPatchSchema,
        response: { 200: DealSchema },
      },
    },
    async (request) =>
      updateDeal(
        app.db,
        officeAgencyId(request),
        request.params.id,
        request.body,
      ),
  );

  app.delete(
    '/deals/:id',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['deals'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
      },
    },
    async (request, reply) => {
      await deleteDeal(app.db, officeAgencyId(request), request.params.id);
      return reply.code(204).send();
    },
  );
}
