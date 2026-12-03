import { randomUUID } from 'node:crypto';
import {
  contracts,
  reservations,
  users,
  vehicles,
  type RentFlowDatabase,
} from '@rentflow/database';
import type { Contract, ContractSummary } from '@rentflow/shared';
import { desc, eq } from 'drizzle-orm';
import { AppError, isUniqueViolation } from '../../errors.js';
import { renderContractPdf } from './pdf.js';
import { removeFiles, writeContractFiles } from './storage.js';

const licenseMimes = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
]);
const signatureMimes = new Set(['image/png', 'image/jpeg']);

export type ContractUpload = {
  reservationId: string;
  license: { buffer: Buffer; mime: string };
  signature: { buffer: Buffer; mime: string };
};

type ContractRecord = Contract & { userId: string };

function requireUpload(
  file: { buffer: Buffer; mime: string },
  label: string,
  allowed: Set<string>,
) {
  if (file.buffer.length === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', `${label} is required`);
  }
  if (!allowed.has(file.mime)) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      `${label} file type is not supported`,
    );
  }
}

export function listContracts(
  db: RentFlowDatabase,
  userId?: string,
): ContractSummary[] {
  const rows = db
    .select({
      id: contracts.id,
      reservationId: contracts.reservationId,
      pdfUrl: contracts.pdfUrl,
      signedAt: contracts.signedAt,
      ownerId: reservations.userId,
    })
    .from(contracts)
    .innerJoin(reservations, eq(contracts.reservationId, reservations.id))
    .where(userId ? eq(reservations.userId, userId) : undefined)
    .orderBy(desc(contracts.signedAt))
    .all();

  return rows.map((row) => ({
    id: row.id,
    reservationId: row.reservationId,
    pdfUrl: row.pdfUrl,
    signedAt: row.signedAt,
  }));
}

export function getContract(
  db: RentFlowDatabase,
  id: string,
): ContractRecord | null {
  const row = db
    .select({
      id: contracts.id,
      reservationId: contracts.reservationId,
      pdfUrl: contracts.pdfUrl,
      signedAt: contracts.signedAt,
      driverLicenseBase64: contracts.driverLicenseBase64,
      signatureBase64: contracts.signatureBase64,
      userId: reservations.userId,
    })
    .from(contracts)
    .innerJoin(reservations, eq(contracts.reservationId, reservations.id))
    .where(eq(contracts.id, id))
    .get();

  return row ?? null;
}

export async function createContract(
  db: RentFlowDatabase,
  storageDir: string,
  userId: string,
  upload: ContractUpload,
): Promise<Contract> {
  requireUpload(upload.license, 'Driver license', licenseMimes);
  requireUpload(upload.signature, 'Signature', signatureMimes);

  const reservation = db
    .select({
      id: reservations.id,
      userId: reservations.userId,
      status: reservations.status,
      startDate: reservations.startDate,
      endDate: reservations.endDate,
      totalCost: reservations.totalCost,
      customerName: users.fullName,
      customerEmail: users.email,
      brand: vehicles.brand,
      model: vehicles.model,
      licensePlate: vehicles.licensePlate,
    })
    .from(reservations)
    .innerJoin(users, eq(reservations.userId, users.id))
    .innerJoin(vehicles, eq(reservations.vehicleId, vehicles.id))
    .where(eq(reservations.id, upload.reservationId))
    .get();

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

  const id = randomUUID();
  const signedAt = new Date().toISOString();
  const signatureMime = upload.signature.mime as 'image/png' | 'image/jpeg';
  const pdf = await renderContractPdf({
    contractId: id,
    customerName: reservation.customerName,
    customerEmail: reservation.customerEmail,
    vehicleLabel: `${reservation.brand} ${reservation.model}`,
    licensePlate: reservation.licensePlate,
    startDate: reservation.startDate,
    endDate: reservation.endDate,
    totalCost: reservation.totalCost,
    signedAt,
    signature: upload.signature.buffer,
    signatureMime,
  });

  const paths = await writeContractFiles(storageDir, id, {
    pdf,
    license: upload.license.buffer,
    licenseMime: upload.license.mime,
    signature: upload.signature.buffer,
    signatureMime,
  });

  try {
    const created = db.transaction((tx) => {
      const current = tx
        .select()
        .from(reservations)
        .where(eq(reservations.id, upload.reservationId))
        .get();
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

      return tx
        .insert(contracts)
        .values({
          id,
          reservationId: current.id,
          driverLicenseBase64: upload.license.buffer.toString('base64'),
          signatureBase64: upload.signature.buffer.toString('base64'),
          pdfUrl: `/api/v1/contracts/${id}/pdf`,
          signedAt,
        })
        .returning()
        .get();
    });

    if (!created)
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not create contract');
    return {
      id: created.id,
      reservationId: created.reservationId,
      pdfUrl: created.pdfUrl,
      signedAt: created.signedAt,
      driverLicenseBase64: created.driverLicenseBase64,
      signatureBase64: created.signatureBase64,
    };
  } catch (error) {
    await removeFiles(paths);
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
}
