import { Type } from '@sinclair/typebox';
import type { AppInstance } from '../../types.js';
import { AppError } from '../../errors.js';
import {
  authenticate,
  officeAgencyId,
  requireOffice,
} from '../../plugins/auth.js';
import { assertOfficeOpen } from '../billing/service.js';
import { requireAgency } from '../agencies/service.js';
import { RentalTermsSchema, UpdateRentalTermsBodySchema } from './schemas.js';
import { getRentalTerms, updateRentalTerms } from './service.js';

export function registerRentalTermsRoutes(app: AppInstance): void {
  app.get(
    '/rental-terms',
    {
      preHandler: authenticate,
      schema: {
        tags: ['rental-terms'],
        security: [{ bearerAuth: [] }],
        querystring: Type.Object(
          {
            agencyId: Type.Optional(Type.String({ minLength: 1 })),
          },
          { additionalProperties: false },
        ),
        response: { 200: RentalTermsSchema },
      },
    },
    async (request) => {
      if (request.user.role === 'CLIENT') {
        if (!request.query.agencyId) {
          throw new AppError(400, 'VALIDATION_ERROR', 'agencyId is required');
        }
        await requireAgency(app.db, request.query.agencyId);
        return getRentalTerms(app.db, request.query.agencyId);
      }
      const agencyId = officeAgencyId(request);
      await assertOfficeOpen(app.db, agencyId);
      return getRentalTerms(app.db, agencyId);
    },
  );

  app.patch(
    '/rental-terms',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['rental-terms'],
        security: [{ bearerAuth: [] }],
        body: UpdateRentalTermsBodySchema,
        response: { 200: RentalTermsSchema },
      },
    },
    async (request) =>
      updateRentalTerms(app.db, officeAgencyId(request), request.body),
  );
}
