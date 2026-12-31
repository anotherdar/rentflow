import { Type } from '@sinclair/typebox';
import { listBody, pageQueryFields, readPage } from '../../pagination.js';
import type { FastifyRequest } from 'fastify';
import type { AppInstance } from '../../types.js';
import { AppError } from '../../errors.js';
import {
  assertOfficeRequestOpen,
  isOfficeRequest,
  officeAgencyId,
  requireRoles,
} from '../../plugins/auth.js';
import { ContractSummarySchema, IdParamsSchema } from '../../schemas.js';
import { readContractLicense } from './hold.js';
import { readContractPdf } from './storage.js';
import { createContract, getContract, listContracts } from './service.js';

const ContractListQuerySchema = Type.Object(
  {
    reservationId: Type.Optional(Type.String({ minLength: 1 })),
    ...pageQueryFields,
  },
  { additionalProperties: false },
);

async function readContractForm(request: FastifyRequest) {
  if (!request.isMultipart()) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Expected multipart form data');
  }

  let reservationId = '';
  let license: { buffer: Buffer; mime: string } | null = null;
  let signature: { buffer: Buffer; mime: string } | null = null;

  for await (const part of request.parts()) {
    if (part.type === 'file') {
      const buffer = await part.toBuffer();
      const file = { buffer, mime: part.mimetype };
      if (part.fieldname === 'driverLicense') license = file;
      if (part.fieldname === 'signature') signature = file;
      continue;
    }

    if (part.fieldname === 'reservationId')
      reservationId = String(part.value).trim();
  }

  if (!reservationId || !signature) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'reservationId and signature are required',
    );
  }

  return { reservationId, license: license ?? undefined, signature };
}

export function registerContractRoutes(app: AppInstance): void {
  app.post(
    '/contracts',
    {
      preHandler: requireRoles('CLIENT'),
      schema: {
        tags: ['contracts'],
        security: [{ bearerAuth: [] }],
        consumes: ['multipart/form-data'],
        description:
          'Multipart fields: reservationId, signature (PNG or JPEG), and optional driverLicense (PNG, JPEG, WEBP, or PDF; required if the user has no profile license).',
        response: { 201: ContractSummarySchema },
      },
    },
    async (request, reply) => {
      const upload = await readContractForm(request);
      const contract = await createContract(
        app.db,
        app.objectStore,
        request.user.sub,
        upload,
      );
      return reply.code(201).send(contract);
    },
  );

  app.get(
    '/contracts',
    {
      preHandler: requireRoles('CLIENT', 'AGENCY', 'STAFF'),
      schema: {
        tags: ['contracts'],
        security: [{ bearerAuth: [] }],
        querystring: ContractListQuerySchema,
        response: { 200: listBody(ContractSummarySchema) },
      },
    },
    async (request) => {
      if (isOfficeRequest(request)) {
        await assertOfficeRequestOpen(request);
        return listContracts(app.db, {
          agencyId: officeAgencyId(request),
          reservationId: request.query.reservationId,
          page: readPage(request.query),
        });
      }
      return listContracts(app.db, {
        userId: request.user.sub,
        reservationId: request.query.reservationId,
        page: readPage(request.query),
      });
    },
  );

  app.get(
    '/contracts/:id',
    {
      preHandler: requireRoles('CLIENT', 'AGENCY', 'STAFF'),
      schema: {
        tags: ['contracts'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: ContractSummarySchema },
      },
    },
    async (request) => {
      const contract = await getContract(app.db, request.params.id);
      if (
        !contract ||
        ((request.user.role === 'CLIENT' &&
          contract.userId !== request.user.sub) ||
          (request.user.role !== 'CLIENT' &&
            contract.agencyId !== request.user.agencyId))
      ) {
        throw new AppError(404, 'NOT_FOUND', 'Contract not found');
      }
      await assertOfficeRequestOpen(request);

      return {
        id: contract.id,
        reservationId: contract.reservationId,
        pdfUrl: contract.pdfUrl,
        signedAt: contract.signedAt,
      };
    },
  );

  app.get(
    '/contracts/:id/license',
    {
      preHandler: requireRoles('CLIENT', 'AGENCY', 'STAFF'),
      schema: {
        tags: ['contracts'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
      },
    },
    async (request, reply) => {
      const contract = await getContract(app.db, request.params.id);
      if (
        !contract ||
        ((request.user.role === 'CLIENT' &&
          contract.userId !== request.user.sub) ||
          (request.user.role !== 'CLIENT' &&
            contract.agencyId !== request.user.agencyId))
      ) {
        throw new AppError(404, 'NOT_FOUND', 'Contract not found');
      }
      await assertOfficeRequestOpen(request);

      const license = await readContractLicense(app.objectStore, contract.id);
      if (!license) throw new AppError(404, 'NOT_FOUND', 'License not found');

      return reply
        .header('cache-control', 'private, no-store')
        .type(license.mime)
        .send(license.body);
    },
  );

  app.get(
    '/contracts/:id/pdf',
    {
      preHandler: requireRoles('CLIENT', 'AGENCY', 'STAFF'),
      schema: {
        tags: ['contracts'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
      },
    },
    async (request, reply) => {
      const contract = await getContract(app.db, request.params.id);
      if (
        !contract ||
        ((request.user.role === 'CLIENT' &&
          contract.userId !== request.user.sub) ||
          (request.user.role !== 'CLIENT' &&
            contract.agencyId !== request.user.agencyId))
      ) {
        throw new AppError(404, 'NOT_FOUND', 'Contract not found');
      }
      await assertOfficeRequestOpen(request);

      const pdf = await readContractPdf(app.objectStore, contract.id);
      if (!pdf) throw new AppError(404, 'NOT_FOUND', 'Contract not found');

      return reply
        .header('cache-control', 'private, no-store')
        .header('content-disposition', `inline; filename="${contract.id}.pdf"`)
        .type('application/pdf')
        .send(pdf);
    },
  );
}
