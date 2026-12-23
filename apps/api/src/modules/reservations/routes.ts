import type { AppInstance } from '../../types.js';
import { AppError } from '../../errors.js';
import { requireRoles } from '../../plugins/auth.js';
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

function assertOwnerOrAdmin(
  reservation: { userId: string },
  user: { sub: string; role: string },
): void {
  if (user.role !== 'ADMIN' && reservation.userId !== user.sub) {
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
      preHandler: requireRoles('CLIENT', 'ADMIN'),
      schema: {
        tags: ['reservations'],
        security: [{ bearerAuth: [] }],
        querystring: ReservationListQuerySchema,
        response: { 200: listBody(ReservationSchema) },
      },
    },
    async (request) => {
      const userId =
        request.user.role === 'ADMIN' ? request.query.userId : request.user.sub;
      return listReservations(app.db, {
        userId,
        status: request.query.status,
        page: readPage(request.query),
      });
    },
  );

  app.get(
    '/reservations/:id',
    {
      preHandler: requireRoles('CLIENT', 'ADMIN'),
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
      assertOwnerOrAdmin(reservation, request.user);
      return reservation;
    },
  );

  app.post(
    '/reservations/:id/approve',
    {
      preHandler: requireRoles('ADMIN'),
      schema: {
        tags: ['reservations'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: ReservationSchema },
      },
    },
    async (request) =>
      approveReservation(app.db, app.objectStore, request.params.id),
  );

  app.post(
    '/reservations/:id/reject',
    {
      preHandler: requireRoles('ADMIN'),
      schema: {
        tags: ['reservations'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        response: { 200: ReservationSchema },
      },
    },
    async (request) =>
      rejectReservation(app.db, app.objectStore, request.params.id),
  );

  app.patch(
    '/reservations/:id/status',
    {
      preHandler: requireRoles('ADMIN'),
      schema: {
        tags: ['reservations'],
        security: [{ bearerAuth: [] }],
        params: IdParamsSchema,
        body: ReservationStatusBodySchema,
        response: { 200: ReservationSchema },
      },
    },
    async (request) =>
      setReservationStatus(
        app.db,
        app.objectStore,
        request.params.id,
        request.body.status,
      ),
  );
}
