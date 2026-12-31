import type { FastifyRequest } from 'fastify';
import type { AppInstance } from '../../types.js';
import { AppError } from '../../errors.js';
import { officeAgencyId, requireOffice } from '../../plugins/auth.js';
import {
  getAgencyOffice,
  setBillingCycle,
} from '../billing/service.js';
import { AuthResponseSchema } from '../auth/schemas.js';
import { tokenClaims } from '../auth/service.js';
import {
  AgencyOfficeSchema,
  AgencyProfileSchema,
  AgencyListItemSchema,
  AgencySlugParamsSchema,
  BillingCycleBodySchema,
  RegisterAgencyBodySchema,
  UpdateAgencyBodySchema,
} from './schemas.js';
import {
  getAgencyBySlug,
  listAgencies,
  readAgencyLogo,
  registerAgency,
  saveAgencyLogo,
  updateAgency,
} from './service.js';
import { Type } from '@sinclair/typebox';

async function readLogoForm(request: FastifyRequest): Promise<Buffer> {
  if (!request.isMultipart()) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Expected multipart form data');
  }
  let image: Buffer | null = null;
  for await (const part of request.parts()) {
    if (part.type === 'file' && part.fieldname === 'logo') {
      image = await part.toBuffer();
    }
  }
  if (!image || image.length === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Logo is required');
  }
  return image;
}

export function registerAgencyRoutes(
  app: AppInstance,
  limits: { max: number; timeWindow: number },
): void {
  const rateLimit = { max: limits.max, timeWindow: limits.timeWindow };

  app.post(
    '/auth/register-agency',
    {
      config: { rateLimit },
      schema: {
        tags: ['auth'],
        body: RegisterAgencyBodySchema,
        response: { 201: AuthResponseSchema },
      },
    },
    async (request, reply) => {
      const user = await registerAgency(app.db, {
        name: request.body.name,
        slug: request.body.slug,
        phone: request.body.phone,
        email: request.body.email,
        address: request.body.address,
        city: request.body.city,
        hours: request.body.hours,
        fullName: request.body.fullName,
        loginEmail: request.body.loginEmail,
        password: request.body.password,
        principalPhone: request.body.principalPhone,
      });
      const accessToken = app.jwt.sign(await tokenClaims(app.db, user.id));
      return reply.code(201).send({ accessToken, user });
    },
  );

  app.get(
    '/agencies',
    {
      schema: {
        tags: ['agencies'],
        response: { 200: Type.Array(AgencyListItemSchema) },
      },
    },
    async () => listAgencies(app.db),
  );

  app.get(
    '/agencies/me',
    {
      preHandler: requireOffice({ allowPastDue: true }),
      schema: {
        tags: ['agencies'],
        security: [{ bearerAuth: [] }],
        response: { 200: AgencyOfficeSchema },
      },
    },
    async (request) => getAgencyOffice(app.db, officeAgencyId(request)),
  );

  app.patch(
    '/agencies/me/billing-cycle',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['agencies'],
        security: [{ bearerAuth: [] }],
        body: BillingCycleBodySchema,
        response: { 200: AgencyOfficeSchema },
      },
    },
    async (request) =>
      setBillingCycle(
        app.db,
        officeAgencyId(request),
        request.body.billingCycle,
      ),
  );

  app.patch(
    '/agencies/me',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['agencies'],
        security: [{ bearerAuth: [] }],
        body: UpdateAgencyBodySchema,
        response: { 200: AgencyProfileSchema },
      },
    },
    async (request) =>
      updateAgency(app.db, officeAgencyId(request), request.body),
  );

  app.post(
    '/agencies/me/logo',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['agencies'],
        security: [{ bearerAuth: [] }],
        consumes: ['multipart/form-data'],
        response: { 200: AgencyProfileSchema },
      },
    },
    async (request) => {
      const image = await readLogoForm(request);
      return saveAgencyLogo(
        app.db,
        app.objectStore,
        officeAgencyId(request),
        image,
      );
    },
  );

  app.get(
    '/agencies/:slug',
    {
      schema: {
        tags: ['agencies'],
        params: AgencySlugParamsSchema,
        response: { 200: AgencyProfileSchema },
      },
    },
    async (request) => getAgencyBySlug(app.db, request.params.slug),
  );

  app.get(
    '/agencies/:slug/logo',
    {
      schema: {
        tags: ['agencies'],
        params: AgencySlugParamsSchema,
      },
    },
    async (request, reply) => {
      const image = await readAgencyLogo(
        app.db,
        app.objectStore,
        request.params.slug,
      );
      return reply
        .header('cache-control', 'public, max-age=86400')
        .type(image.mime)
        .send(image.body);
    },
  );
}
