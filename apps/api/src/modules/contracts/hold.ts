import {
  contracts,
  reservations,
  users,
  type RentFlowDatabase,
} from '@rentflow/database';
import type { VehicleStatus } from '@rentflow/shared';
import { and, desc, eq, inArray } from 'drizzle-orm';
import type { ObjectStore } from '../media/object-store.js';
import { findStoredImage, removeStoredImage } from '../media/storage.js';

const openRentalStatuses = ['PENDING', 'APPROVED', 'ACTIVE'] as const;

export async function readContractLicense(
  store: ObjectStore,
  contractId: string,
): Promise<{ body: Buffer; mime: string } | null> {
  return findStoredImage(store, 'licenses', contractId);
}

async function licenseHeld(
  store: ObjectStore,
  contractId: string,
): Promise<boolean> {
  return Boolean(await store.get('licenses', contractId));
}

export async function userHasOpenRental(
  db: RentFlowDatabase,
  userId: string,
): Promise<boolean> {
  const [row] = await db
    .select({ id: reservations.id })
    .from(reservations)
    .where(
      and(
        eq(reservations.userId, userId),
        inArray(reservations.status, [...openRentalStatuses]),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function userHasHeldLicense(
  db: RentFlowDatabase,
  store: ObjectStore,
  userId: string,
): Promise<boolean> {
  const rows = await db
    .select({ id: contracts.id })
    .from(contracts)
    .innerJoin(reservations, eq(contracts.reservationId, reservations.id))
    .where(eq(reservations.userId, userId));
  for (const row of rows) {
    if (await licenseHeld(store, row.id)) return true;
  }
  return false;
}

export async function clearProfileLicenseIfIdle(
  db: RentFlowDatabase,
  store: ObjectStore,
  userId: string,
): Promise<void> {
  if (await userHasOpenRental(db, userId)) return;
  if (await userHasHeldLicense(db, store, userId)) return;
  await removeStoredImage(store, 'documents', userId);
  await db.update(users).set({ documentUrl: null }).where(eq(users.id, userId));
}

async function contractsForVehicle(db: RentFlowDatabase, vehicleId: string) {
  return db
    .select({
      id: contracts.id,
      userId: reservations.userId,
    })
    .from(contracts)
    .innerJoin(reservations, eq(contracts.reservationId, reservations.id))
    .where(eq(reservations.vehicleId, vehicleId))
    .orderBy(desc(contracts.signedAt));
}

async function dropHeldLicense(
  db: RentFlowDatabase,
  store: ObjectStore,
  contractId: string,
  userId: string,
): Promise<void> {
  if (!(await licenseHeld(store, contractId))) return;
  await removeStoredImage(store, 'licenses', contractId);
  await clearProfileLicenseIfIdle(db, store, userId);
}

export async function releaseHeldLicenses(
  db: RentFlowDatabase,
  store: ObjectStore,
  vehicleId: string,
  previous: VehicleStatus,
  next: VehicleStatus,
): Promise<void> {
  if (previous === next) return;

  if (next === 'CLEANING' && previous === 'INSPECTION') {
    const [last] = await contractsForVehicle(db, vehicleId);
    if (!last) return;
    await dropHeldLicense(db, store, last.id, last.userId);
    return;
  }

  if (next !== 'AVAILABLE') return;

  const rows = await contractsForVehicle(db, vehicleId);
  for (const row of rows) {
    await dropHeldLicense(db, store, row.id, row.userId);
  }
}
