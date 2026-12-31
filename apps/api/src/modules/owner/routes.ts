import { Type } from '@sinclair/typebox';
import type { AppInstance } from '../../types.js';
import { listBody, readPage } from '../../pagination.js';
import { requireOwner } from '../../plugins/auth.js';
import { IdParamsSchema } from '../../schemas.js';
import {
  BoostSchema,
  CampaignSchema,
  CreateOwnerStaffBodySchema,
  DateRangeBodySchema,
  OwnerAgencyDetailSchema,
  OwnerAgencyListQuerySchema,
  OwnerAgencyRowSchema,
  OwnerReportSchema,
  OwnerUserDetailSchema,
  OwnerUserListQuerySchema,
  OwnerUserSchema,
  PaymentSchema,
  RecordPaymentBodySchema,
  SetPlanBodySchema,
} from './schemas.js';
import {
  createBoost,
  createCampaign,
  deleteBoost,
  deleteCampaign,
  listBoosts,
  listCampaigns,
  listPayments,
  recordPayment,
  setAgencyPlan,
} from '../billing/service.js';
import { getOwnerAgency as loadOwnerAgency } from './service.js';
import {
  createOwnerStaff,
  getOwnerAgency,
  getOwnerReport,
  getOwnerUser,
  listOwnerAgencies,
  listOwnerUsers,
  restoreOwnerAgency,
  restoreOwnerUser,
  suspendOwnerAgency,
  suspendOwnerUser,
  unlockOwnerUser,
  type OwnerStaffInput,
} from './service.js';

export function registerOwnerRoutes(app: AppInstance): void {
  app.get(
    '/owner/agencies',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        querystring: OwnerAgencyListQuerySchema,
        response: { 200: listBody(OwnerAgencyRowSchema) },
      },
    },
    async (request) => listOwnerAgencies(app.db, readPage(request.query)),
  );

  app.get(
    '/owner/agencies/:id',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: OwnerAgencyDetailSchema },
      },
    },
    async (request) => getOwnerAgency(app.db, request.params.id),
  );

  app.post(
    '/owner/agencies/:id/suspend',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: OwnerAgencyDetailSchema },
      },
    },
    async (request) => suspendOwnerAgency(app.db, request.params.id),
  );

  app.post(
    '/owner/agencies/:id/restore',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: OwnerAgencyDetailSchema },
      },
    },
    async (request) => restoreOwnerAgency(app.db, request.params.id),
  );

  app.get(
    '/owner/users',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        querystring: OwnerUserListQuerySchema,
        response: { 200: listBody(OwnerUserSchema) },
      },
    },
    async (request) =>
      listOwnerUsers(
        app.db,
        { role: request.query.role, q: request.query.q },
        readPage(request.query),
      ),
  );

  app.post(
    '/owner/users',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        body: CreateOwnerStaffBodySchema,
        response: { 201: OwnerUserSchema },
      },
    },
    async (request, reply) => {
      const user = await createOwnerStaff(
        app.db,
        request.body as OwnerStaffInput,
      );
      return reply.code(201).send(user);
    },
  );

  app.get(
    '/owner/users/:id',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: OwnerUserDetailSchema },
      },
    },
    async (request) => getOwnerUser(app.db, request.params.id),
  );

  app.post(
    '/owner/users/:id/suspend',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: OwnerUserSchema },
      },
    },
    async (request) =>
      suspendOwnerUser(app.db, request.params.id, request.user.sub),
  );

  app.post(
    '/owner/users/:id/restore',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: OwnerUserSchema },
      },
    },
    async (request) => restoreOwnerUser(app.db, request.params.id),
  );

  app.post(
    '/owner/users/:id/unlock',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: OwnerUserSchema },
      },
    },
    async (request) => unlockOwnerUser(app.db, request.params.id),
  );

  app.get(
    '/owner/report',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        response: { 200: OwnerReportSchema },
      },
    },
    async () => getOwnerReport(app.db),
  );

  app.post(
    '/owner/agencies/:id/payments',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        body: RecordPaymentBodySchema,
        response: { 201: PaymentSchema },
      },
    },
    async (request, reply) => {
      const payment = await recordPayment(app.db, {
        agencyId: request.params.id,
        amountCents: request.body.amountCents,
        kind: request.body.kind,
        paidAt: request.body.paidAt,
        recordedBy: request.user.sub,
      });
      return reply.code(201).send(payment);
    },
  );

  app.get(
    '/owner/agencies/:id/payments',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: Type.Array(PaymentSchema) },
      },
    },
    async (request) => listPayments(app.db, request.params.id),
  );

  app.patch(
    '/owner/agencies/:id/plan',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        body: SetPlanBodySchema,
        response: { 200: OwnerAgencyDetailSchema },
      },
    },
    async (request) => {
      await setAgencyPlan(app.db, request.params.id, request.body);
      return loadOwnerAgency(app.db, request.params.id);
    },
  );

  app.get(
    '/owner/agencies/:id/boosts',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: Type.Array(BoostSchema) },
      },
    },
    async (request) => listBoosts(app.db, request.params.id),
  );

  app.get(
    '/owner/agencies/:id/campaigns',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: Type.Array(CampaignSchema) },
      },
    },
    async (request) => listCampaigns(app.db, request.params.id),
  );

  app.post(
    '/owner/vehicles/:id/boosts',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        body: DateRangeBodySchema,
        response: { 201: BoostSchema },
      },
    },
    async (request, reply) => {
      const boost = await createBoost(
        app.db,
        request.params.id,
        request.body.startsAt,
        request.body.endsAt,
      );
      return reply.code(201).send(boost);
    },
  );

  app.delete(
    '/owner/boosts/:id',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
      },
    },
    async (request, reply) => {
      await deleteBoost(app.db, request.params.id);
      return reply.code(204).send();
    },
  );

  app.post(
    '/owner/agencies/:id/campaigns',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        body: DateRangeBodySchema,
        response: { 201: CampaignSchema },
      },
    },
    async (request, reply) => {
      const campaign = await createCampaign(
        app.db,
        request.params.id,
        request.body.startsAt,
        request.body.endsAt,
      );
      return reply.code(201).send(campaign);
    },
  );

  app.delete(
    '/owner/campaigns/:id',
    {
      preHandler: requireOwner(),
      schema: {
        tags: ['owner'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
      },
    },
    async (request, reply) => {
      await deleteCampaign(app.db, request.params.id);
      return reply.code(204).send();
    },
  );
}
