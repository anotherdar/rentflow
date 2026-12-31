import { randomUUID } from 'node:crypto';
import {
  agencies,
  contracts,
  reservations,
  vehicles,
  type RentFlowDatabase,
} from '@rentflow/database';
import { rateForReservation } from '../billing/service.js';
import { releaseHeldLicenses } from '../contracts/hold.js';
import type { ObjectStore } from '../media/object-store.js';
import {
  blockingReservationStatuses,
  calculateTotalCost,
  utcToday,
  validateReservationDates,
  type Currency,
  type Page,
  type Reservation,
  type ReservationStatus,
} from '@rentflow/shared';
import { and, desc, eq, gt, inArray, lt, sql } from 'drizzle-orm';
import { pageResult, rowTotal, type PageBounds } from '../../pagination.js';
import { AppError } from '../../errors.js';

const reservationColumns = {
  id: reservations.id,
  agencyId: reservations.agencyId,
  userId: reservations.userId,
  vehicleId: reservations.vehicleId,
  startDate: reservations.startDate,
  endDate: reservations.endDate,
  totalCost: reservations.totalCost,
  currency: reservations.currency,
  status: reservations.status,
  createdAt: reservations.createdAt,
  licensePlate: vehicles.licensePlate,
  brand: vehicles.brand,
  model: vehicles.model,
  dailyRate: vehicles.dailyRate,
};

type ReservationRow = {
  id: string;
  agencyId: string;
  userId: string;
  vehicleId: string;
  startDate: string;
  endDate: string;
  totalCost: number;
  currency: Currency;
  status: ReservationStatus;
  createdAt: string;
  licensePlate: string;
  brand: string;
  model: string;
  dailyRate: number;
};

function mapReservation(row: ReservationRow): Reservation {
  return {
    id: row.id,
    agencyId: row.agencyId,
    userId: row.userId,
    vehicleId: row.vehicleId,
    startDate: row.startDate,
    endDate: row.endDate,
    totalCost: row.totalCost,
    currency: row.currency,
    status: row.status,
    createdAt: row.createdAt,
    vehicle: {
      licensePlate: row.licensePlate,
      brand: row.brand,
      model: row.model,
      dailyRate: row.dailyRate,
    },
  };
}

const transitions: Record<ReservationStatus, readonly ReservationStatus[]> = {
  PENDING: ['APPROVED', 'CANCELLED'],
  APPROVED: ['ACTIVE', 'CANCELLED'],
  ACTIVE: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

function reservationQuery(db: RentFlowDatabase) {
  return db
    .select(reservationColumns)
    .from(reservations)
    .innerJoin(vehicles, eq(reservations.vehicleId, vehicles.id));
}

export async function getReservation(
  db: RentFlowDatabase,
  id: string,
): Promise<Reservation | null> {
  const [row] = await reservationQuery(db)
    .where(eq(reservations.id, id))
    .limit(1);
  return row ? mapReservation(row) : null;
}

async function requireReservation(
  db: RentFlowDatabase,
  id: string,
): Promise<Reservation> {
  const reservation = await getReservation(db, id);
  if (!reservation)
    throw new AppError(404, 'NOT_FOUND', 'Reservation not found');
  return reservation;
}

function reservationWhere(filter: {
  userId?: string;
  agencyId?: string;
  status?: ReservationStatus;
}) {
  const conditions = [];
  if (filter.userId) conditions.push(eq(reservations.userId, filter.userId));
  if (filter.agencyId) conditions.push(eq(reservations.agencyId, filter.agencyId));
  if (filter.status) conditions.push(eq(reservations.status, filter.status));
  if (conditions.length === 0) return undefined;
  return and(...conditions);
}

export async function listReservations(
  db: RentFlowDatabase,
  filter: {
    userId?: string;
    agencyId?: string;
    status?: ReservationStatus;
    page?: PageBounds;
  },
): Promise<Reservation[] | Page<Reservation>> {
  const where = reservationWhere(filter);
  if (!filter.page) {
    const rows = await reservationQuery(db)
      .where(where)
      .orderBy(desc(reservations.createdAt));
    return rows.map(mapReservation);
  }

  const [counted] = await db
    .select({ total: sql<number>`cast(count(*) as integer)` })
    .from(reservations)
    .where(where);
  if (!counted) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Could not count reservations');
  }
  const rows = await reservationQuery(db)
    .where(where)
    .orderBy(desc(reservations.createdAt))
    .limit(filter.page.pageSize)
    .offset((filter.page.page - 1) * filter.page.pageSize);
  return pageResult(
    rows.map(mapReservation),
    filter.page,
    rowTotal(counted.total),
  );
}

export async function createReservation(
  db: RentFlowDatabase,
  input: {
    userId: string;
    vehicleId: string;
    startDate: string;
    endDate: string;
  },
): Promise<Reservation> {
  const dates = validateReservationDates(
    input.startDate,
    input.endDate,
    utcToday(),
  );
  if (!dates.ok) {
    const message =
      dates.reason === 'START_IN_PAST'
        ? 'Reservation start date cannot be in the past'
        : 'Reservation dates are invalid';
    throw new AppError(400, 'VALIDATION_ERROR', message);
  }

  const [listed] = await db
    .select({ dailyRate: vehicles.dailyRate })
    .from(vehicles)
    .where(eq(vehicles.id, input.vehicleId))
    .limit(1);
  const dealRate = listed
    ? await rateForReservation(
        db,
        input.vehicleId,
        listed.dailyRate,
        input.startDate,
      )
    : null;

  const id = await db.transaction(async (tx) => {
    const [vehicle] = await tx
      .select()
      .from(vehicles)
      .where(eq(vehicles.id, input.vehicleId))
      .for('update')
      .limit(1);
    if (!vehicle) throw new AppError(404, 'NOT_FOUND', 'Vehicle not found');
    if (vehicle.status !== 'AVAILABLE') {
      throw new AppError(
        409,
        'VEHICLE_UNAVAILABLE',
        'Vehicle cannot be reserved in its current status',
      );
    }
    const [agency] = await tx
      .select({ status: agencies.status })
      .from(agencies)
      .where(eq(agencies.id, vehicle.agencyId))
      .limit(1);
    if (!agency || agency.status !== 'ACTIVE') {
      throw new AppError(
        409,
        'AGENCY_SUSPENDED',
        'This agency is not accepting new reservations',
      );
    }

    const [conflict] = await tx
      .select({ id: reservations.id })
      .from(reservations)
      .where(
        and(
          eq(reservations.vehicleId, input.vehicleId),
          inArray(reservations.status, [...blockingReservationStatuses]),
          lt(reservations.startDate, input.endDate),
          gt(reservations.endDate, input.startDate),
        ),
      )
      .limit(1);

    if (conflict) {
      throw new AppError(
        409,
        'RESERVATION_OVERLAP',
        'Vehicle is already reserved for those dates',
      );
    }

    const [created] = await tx
      .insert(reservations)
      .values({
        id: randomUUID(),
        agencyId: vehicle.agencyId,
        userId: input.userId,
        vehicleId: input.vehicleId,
        startDate: input.startDate,
        endDate: input.endDate,
        totalCost: calculateTotalCost(
          dealRate ?? vehicle.dailyRate,
          dates.days,
        ),
        currency: vehicle.currency,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      })
      .returning({ id: reservations.id });

    if (!created)
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not create reservation');
    return created.id;
  });

  return requireReservation(db, id);
}

export async function setReservationStatus(
  db: RentFlowDatabase,
  store: ObjectStore,
  id: string,
  status: ReservationStatus,
): Promise<Reservation> {
  let released:
    | {
        vehicleId: string;
        previous: 'RENTED';
        next: 'INSPECTION' | 'AVAILABLE';
      }
    | undefined;

  await db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(reservations)
      .where(eq(reservations.id, id))
      .for('update')
      .limit(1);
    if (!current) throw new AppError(404, 'NOT_FOUND', 'Reservation not found');

    if (!transitions[current.status].includes(status)) {
      throw new AppError(
        409,
        'INVALID_STATUS_TRANSITION',
        `Cannot change reservation from ${current.status} to ${status}`,
      );
    }

    if (status === 'ACTIVE') {
      const [contract] = await tx
        .select({ id: contracts.id })
        .from(contracts)
        .where(eq(contracts.reservationId, id))
        .limit(1);
      if (!contract) {
        throw new AppError(
          409,
          'CONTRACT_REQUIRED',
          'A signed contract is required before the reservation can become active',
        );
      }
    }

    const updated = await tx
      .update(reservations)
      .set({ status })
      .where(
        and(eq(reservations.id, id), eq(reservations.status, current.status)),
      )
      .returning({ id: reservations.id });
    if (updated.length === 0) {
      throw new AppError(
        409,
        'INVALID_STATUS_TRANSITION',
        'Reservation status changed',
      );
    }

    if (status !== 'COMPLETED' && status !== 'CANCELLED') return;

    const [vehicle] = await tx
      .select({ id: vehicles.id, status: vehicles.status })
      .from(vehicles)
      .where(eq(vehicles.id, current.vehicleId))
      .for('update')
      .limit(1);
    if (!vehicle || vehicle.status !== 'RENTED') return;

    const nextVehicleStatus =
      status === 'COMPLETED' || current.status === 'ACTIVE'
        ? 'INSPECTION'
        : 'AVAILABLE';
    await tx
      .update(vehicles)
      .set({ status: nextVehicleStatus })
      .where(eq(vehicles.id, vehicle.id));
    released = {
      vehicleId: vehicle.id,
      previous: 'RENTED',
      next: nextVehicleStatus,
    };
  });
  if (released) {
    await releaseHeldLicenses(
      db,
      store,
      released.vehicleId,
      released.previous,
      released.next,
    );
  }
  return requireReservation(db, id);
}

export async function approveReservation(
  db: RentFlowDatabase,
  store: ObjectStore,
  id: string,
): Promise<Reservation> {
  return setReservationStatus(db, store, id, 'APPROVED');
}

export async function rejectReservation(
  db: RentFlowDatabase,
  store: ObjectStore,
  id: string,
): Promise<Reservation> {
  const [current] = await db
    .select({ status: reservations.status })
    .from(reservations)
    .where(eq(reservations.id, id))
    .limit(1);
  if (!current) throw new AppError(404, 'NOT_FOUND', 'Reservation not found');
  if (current.status !== 'PENDING') {
    throw new AppError(
      409,
      'RESERVATION_NOT_PENDING',
      'Only pending reservations can be rejected',
    );
  }
  return setReservationStatus(db, store, id, 'CANCELLED');
}
