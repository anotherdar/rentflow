import { randomUUID } from 'node:crypto';
import {
  agencies,
  contracts,
  reservations,
  users,
  vehicles,
  type RentFlowDatabase,
} from '@rentflow/database';
import type { ContractSummary, Page } from '@rentflow/shared';
import { and, desc, eq, sql } from 'drizzle-orm';
import { AppError, isUniqueViolation } from '../../errors.js';
import { pageResult, rowTotal, type PageBounds } from '../../pagination.js';
import type { ObjectStore } from '../media/object-store.js';
import {
  compressLicenseImage,
  compressSignatureImage,
} from '../media/compress.js';
import { findStoredImage } from '../media/storage.js';
import { renderContractPdf } from './pdf.js';
import { removeFiles, writeContractFiles, type StoredRef } from './storage.js';

export type ContractUpload = {
  reservationId: string;
  license?: { buffer: Buffer; mime: string };
  signature: { buffer: Buffer; mime: string };
};

type ContractRecord = ContractSummary & { userId: string; agencyId: string };

function requireUpload(file: { buffer: Buffer }, label: string) {
  if (file.buffer.length === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', `${label} is required`);
  }
}

function contractWhere(filter: {
  userId?: string;
  agencyId?: string;
  reservationId?: string;
}) {
  const conditions = [];
  if (filter.userId) conditions.push(eq(reservations.userId, filter.userId));
  if (filter.agencyId) conditions.push(eq(contracts.agencyId, filter.agencyId));
  if (filter.reservationId) {
    conditions.push(eq(contracts.reservationId, filter.reservationId));
  }
  if (conditions.length === 0) return undefined;
  return and(...conditions);
}

function toContractSummary(row: {
  id: string;
  reservationId: string;
  pdfUrl: string;
  signedAt: string;
}): ContractSummary {
  return {
    id: row.id,
    reservationId: row.reservationId,
    pdfUrl: row.pdfUrl,
    signedAt: row.signedAt,
  };
}

export async function listContracts(
  db: RentFlowDatabase,
  filter: {
    userId?: string;
    agencyId?: string;
    reservationId?: string;
    page?: PageBounds;
  },
): Promise<ContractSummary[] | Page<ContractSummary>> {
  const where = contractWhere(filter);
  const listed = () =>
    db
      .select({
        id: contracts.id,
        reservationId: contracts.reservationId,
        pdfUrl: contracts.pdfUrl,
        signedAt: contracts.signedAt,
      })
      .from(contracts)
      .innerJoin(reservations, eq(contracts.reservationId, reservations.id))
      .where(where)
      .orderBy(desc(contracts.signedAt));

  if (!filter.page) {
    const rows = await listed();
    return rows.map(toContractSummary);
  }

  const [counted] = await db
    .select({ total: sql<number>`cast(count(*) as integer)` })
    .from(contracts)
    .innerJoin(reservations, eq(contracts.reservationId, reservations.id))
    .where(where);
  if (!counted) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Could not count contracts');
  }
  const rows = await listed()
    .limit(filter.page.pageSize)
    .offset((filter.page.page - 1) * filter.page.pageSize);
  return pageResult(
    rows.map(toContractSummary),
    filter.page,
    rowTotal(counted.total),
  );
}

export async function getContract(
  db: RentFlowDatabase,
  id: string,
): Promise<ContractRecord | null> {
  const [row] = await db
    .select({
      id: contracts.id,
      reservationId: contracts.reservationId,
      pdfUrl: contracts.pdfUrl,
      signedAt: contracts.signedAt,
      userId: reservations.userId,
      agencyId: contracts.agencyId,
    })
    .from(contracts)
    .innerJoin(reservations, eq(contracts.reservationId, reservations.id))
    .where(eq(contracts.id, id))
    .limit(1);

  return row ?? null;
}

export async function createContract(
  db: RentFlowDatabase,
  store: ObjectStore,
  userId: string,
  upload: ContractUpload,
): Promise<ContractSummary> {
  if (upload.license) {
    requireUpload(upload.license, 'Driver license');
  }
  requireUpload(upload.signature, 'Signature');

  const [reservation] = await db
    .select({
      id: reservations.id,
      userId: reservations.userId,
      status: reservations.status,
      startDate: reservations.startDate,
      endDate: reservations.endDate,
      totalCost: reservations.totalCost,
      currency: reservations.currency,
      customerName: users.fullName,
      customerEmail: users.email,
      documentUrl: users.documentUrl,
      brand: vehicles.brand,
      model: vehicles.model,
      licensePlate: vehicles.licensePlate,
      agencyId: reservations.agencyId,
      agencyName: agencies.name,
    })
    .from(reservations)
    .innerJoin(users, eq(reservations.userId, users.id))
    .innerJoin(vehicles, eq(reservations.vehicleId, vehicles.id))
    .innerJoin(agencies, eq(reservations.agencyId, agencies.id))
    .where(eq(reservations.id, upload.reservationId))
    .limit(1);

  if (!reservation || reservation.userId !== userId) {
    throw new AppError(404, 'NOT_FOUND', 'Reservation not found');
  }
  if (reservation.status !== 'APPROVED') {
    throw new AppError(
      409,
      'RESERVATION_NOT_APPROVED',
      'A contract can only be created for an approved reservation',
    );
  }

  let licenseBuffer = upload.license?.buffer;
  if (!licenseBuffer) {
    if (!reservation.documentUrl) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Driver license is required');
    }
    const stored = await findStoredImage(store, 'documents', userId);
    if (!stored) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Driver license is required');
    }
    licenseBuffer = stored.body;
  }

  const signature = await compressSignatureImage(upload.signature.buffer);
  const license = await compressLicenseImage(licenseBuffer);

  const saveProfileLicense = !reservation.documentUrl;
  const id = randomUUID();
  const signedAt = new Date().toISOString();
  const signatureMime = signature.mime as 'image/png' | 'image/jpeg';
  const pdf = await renderContractPdf({
    contractId: id,
    customerName: reservation.customerName,
    customerEmail: reservation.customerEmail,
    vehicleLabel: `${reservation.brand} ${reservation.model}`,
    licensePlate: reservation.licensePlate,
    startDate: reservation.startDate,
    endDate: reservation.endDate,
    totalCost: reservation.totalCost,
    currency: reservation.currency,
    signedAt,
    signature: signature.body,
    signatureMime,
    agencyName: reservation.agencyName,
  });

  const paths: StoredRef[] = await writeContractFiles(store, id, {
    pdf,
    license: license.body,
    licenseMime: license.mime,
  });

  if (saveProfileLicense) {
    await store.put('documents', userId, license.body, license.mime);
    paths.push({ bucket: 'documents', key: userId });
  }

  try {
    const created = await db.transaction(async (tx) => {
      const [current] = await tx
        .select()
        .from(reservations)
        .where(eq(reservations.id, upload.reservationId))
        .limit(1);
      if (!current || current.userId !== userId) {
        throw new AppError(404, 'NOT_FOUND', 'Reservation not found');
      }
      if (current.status !== 'APPROVED') {
        throw new AppError(
          409,
          'RESERVATION_NOT_APPROVED',
          'A contract can only be created for an approved reservation',
        );
      }

      const [row] = await tx
        .insert(contracts)
        .values({
          id,
          agencyId: current.agencyId,
          reservationId: current.id,
          pdfUrl: `/api/v1/contracts/${id}/pdf`,
          signedAt,
        })
        .returning();
      await tx
        .update(vehicles)
        .set({ status: 'RENTED' })
        .where(eq(vehicles.id, current.vehicleId));
      if (saveProfileLicense) {
        await tx
          .update(users)
          .set({ documentUrl: `/api/v1/users/${userId}/document` })
          .where(eq(users.id, userId));
      }
      return row;
    });

    if (!created)
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not create contract');
    return {
      id: created.id,
      reservationId: created.reservationId,
      pdfUrl: created.pdfUrl,
      signedAt: created.signedAt,
    };
  } catch (error) {
    try {
      await removeFiles(store, paths);
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        'Contract was not saved and stored files could not be removed',
      );
    }
    throwContractWriteError(error);
  }
}

function throwContractWriteError(error: unknown): never {
  if (error instanceof AppError) throw error;
  if (isUniqueViolation(error)) {
    throw new AppError(
      409,
      'CONTRACT_EXISTS',
      'This reservation already has a contract',
    );
  }
  throw error;
}
