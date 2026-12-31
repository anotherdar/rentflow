import type { AppInstance } from '../../types.js';
import { AppError } from '../../errors.js';
import {
  assertOfficeRequestOpen,
  isOfficeRequest,
  officeAgencyId,
  requireOffice,
  requireRoles,
} from '../../plugins/auth.js';
import { listBody, readPage } from '../../pagination.js';
import { IdParamsSchema } from '../../schemas.js';
import {
  CreateReservationBodySchema,
  ReservationListQuerySchema,
  ReservationSchema,
  ReservationStatusBodySchema,
} from './schemas.js';
import {
  approveReservation,
  createReservation,
  getReservation,
  listReservations,
  rejectReservation,
  setReservationStatus,
} from './service.js';

function assertReservationAccess(
  reservation: { userId: string; agencyId: string },
  user: { sub: string; role: string; agencyId: string | null },
): void {
  if (user.role === 'CLIENT') {
    if (reservation.userId !== user.sub) {
      throw new AppError(404, 'NOT_FOUND', 'Reservation not found');
    }
    return;
  }
  if (user.agencyId !== reservation.agencyId) {
    throw new AppError(404, 'NOT_FOUND', 'Reservation not found');
  }
}

export function registerReservationRoutes(app: AppInstance): void {
  app.post(
    '/reservations',
    {
      preHandler: requireRoles('CLIENT'),
      schema: {
        tags: ['reservations'],
        security: [{ bearerAuth: [] }],
        body: CreateReservationBodySchema,
        response: { 201: ReservationSchema },
      },
    },
    async (request, reply) => {
      const reservation = await createReservation(app.db, {
        userId: request.user.sub,
        vehicleId: request.body.vehicleId,
        startDate: request.body.startDate,
        endDate: request.body.endDate,
      });
      return reply.code(201).send(reservation);
    },
  );

  app.get(
    '/reservations',
    {
      preHandler: requireRoles('CLIENT', 'AGENCY', 'STAFF'),
      schema: {
        tags: ['reservations'],
        security: [{ bearerAuth: [] }],
        querystring: ReservationListQuerySchema,
        response: { 200: listBody(ReservationSchema) },
      },
    },
    async (request) => {
      if (isOfficeRequest(request)) {
        await assertOfficeRequestOpen(request);
        return listReservations(app.db, {
          agencyId: officeAgencyId(request),
          userId: request.query.userId,
          status: request.query.status,
          page: readPage(request.query),
        });
      }
      return listReservations(app.db, {
        userId: request.user.sub,
        status: request.query.status,
        page: readPage(request.query),
      });
    },
  );

  app.get(
    '/reservations/:id',
    {
      preHandler: requireRoles('CLIENT', 'AGENCY', 'STAFF'),
      schema: {
        tags: ['reservations'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: ReservationSchema },
      },
    },
    async (request) => {
      const reservation = await getReservation(app.db, request.params.id);
      if (!reservation)
        throw new AppError(404, 'NOT_FOUND', 'Reservation not found');
      assertReservationAccess(reservation, request.user);
      await assertOfficeRequestOpen(request);
      return reservation;
    },
  );

  app.post(
    '/reservations/:id/approve',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['reservations'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: ReservationSchema },
      },
    },
    async (request) => {
      const reservation = await getReservation(app.db, request.params.id);
      if (!reservation)
        throw new AppError(404, 'NOT_FOUND', 'Reservation not found');
      assertReservationAccess(reservation, request.user);
      return approveReservation(app.db, app.objectStore, request.params.id);
    },
  );

  app.post(
    '/reservations/:id/reject',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['reservations'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: ReservationSchema },
      },
    },
    async (request) => {
      const reservation = await getReservation(app.db, request.params.id);
      if (!reservation)
        throw new AppError(404, 'NOT_FOUND', 'Reservation not found');
      assertReservationAccess(reservation, request.user);
      return rejectReservation(app.db, app.objectStore, request.params.id);
    },
  );

  app.patch(
    '/reservations/:id/status',
    {
      preHandler: requireOffice(),
      schema: {
        tags: ['reservations'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        body: ReservationStatusBodySchema,
        response: { 200: ReservationSchema },
      },
    },
    async (request) => {
      const reservation = await getReservation(app.db, request.params.id);
      if (!reservation)
        throw new AppError(404, 'NOT_FOUND', 'Reservation not found');
      assertReservationAccess(reservation, request.user);
      return setReservationStatus(
        app.db,
        app.objectStore,
        request.params.id,
        request.body.status,
      );
    },
  );
}
