import { Type } from '@sinclair/typebox';
import type { FastifyRequest } from 'fastify';
import type { AppInstance } from '../../types.js';
import { AppError } from '../../errors.js';
import { requireRoles } from '../../plugins/auth.js';
import {
  ContractSchema,
  ContractSummarySchema,
  IdParamsSchema,
} from '../../schemas.js';
import { readContractPdf } from './storage.js';
import { createContract, getContract, listContracts } from './service.js';

const ContractListQuerySchema = Type.Object(
  {
    reservationId: Type.Optional(Type.String({ minLength: 1 })),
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

  if (!reservationId || !license || !signature) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'reservationId, driverLicense, and signature are required',
    );
  }

  return { reservationId, license, signature };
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
          'Multipart fields: reservationId, driverLicense (PNG, JPEG, WEBP, or PDF), signature (PNG or JPEG).',
        response: { 201: ContractSchema },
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
      preHandler: requireRoles('CLIENT', 'ADMIN'),
      schema: {
        tags: ['contracts'],
        security: [{ bearerAuth: [] }],
        querystring: ContractListQuerySchema,
        response: { 200: Type.Array(ContractSummarySchema) },
      },
    },
    async (request) => {
      const userId =
        request.user.role === 'ADMIN' ? undefined : request.user.sub;
      const contractsForUser = await listContracts(app.db, userId);
      if (!request.query.reservationId) return contractsForUser;
      return contractsForUser.filter(
        (contract) => contract.reservationId === request.query.reservationId,
      );
    },
  );

  app.get(
    '/contracts/:id',
    {
      preHandler: requireRoles('CLIENT', 'ADMIN'),
      schema: {
        tags: ['contracts'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: ContractSchema },
      },
    },
    async (request) => {
      const contract = await getContract(app.db, request.params.id);
      if (
        !contract ||
        (request.user.role !== 'ADMIN' && contract.userId !== request.user.sub)
      ) {
        throw new AppError(404, 'NOT_FOUND', 'Contract not found');
      }

      return {
        id: contract.id,
        reservationId: contract.reservationId,
        pdfUrl: contract.pdfUrl,
        signedAt: contract.signedAt,
        driverLicenseBase64: contract.driverLicenseBase64,
        signatureBase64: contract.signatureBase64,
      };
    },
  );

  app.get(
    '/contracts/:id/pdf',
    {
      preHandler: requireRoles('CLIENT', 'ADMIN'),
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
        (request.user.role !== 'ADMIN' && contract.userId !== request.user.sub)
      ) {
        throw new AppError(404, 'NOT_FOUND', 'Contract not found');
      }

      const pdf = await readContractPdf(app.objectStore, contract.id);
      if (!pdf) throw new AppError(404, 'NOT_FOUND', 'Contract not found');

      return reply
        .type('application/pdf')
        .header('content-disposition', `inline; filename="${contract.id}.pdf"`)
        .send(pdf);
    },
  );
}
