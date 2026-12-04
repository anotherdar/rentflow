import type { AppInstance } from '../../types.js';
import { authenticate, requireRoles } from '../../plugins/auth.js';
import {
  RentalTermsSchema,
  UpdateRentalTermsBodySchema,
} from './schemas.js';
import { getRentalTerms, updateRentalTerms } from './service.js';

export function registerRentalTermsRoutes(app: AppInstance): void {
  app.get(
    '/rental-terms',
    {
      preHandler: authenticate,
      schema: {
        tags: ['rental-terms'],
        security: [{ bearerAuth: [] }],
        response: { 200: RentalTermsSchema },
      },
    },
    async () => getRentalTerms(app.db),
  );

  app.patch(
    '/rental-terms',
    {
      preHandler: requireRoles('ADMIN'),
      schema: {
        tags: ['rental-terms'],
        security: [{ bearerAuth: [] }],
        body: UpdateRentalTermsBodySchema,
        response: { 200: RentalTermsSchema },
      },
    },
    async (request) => updateRentalTerms(app.db, request.body),
  );
}
