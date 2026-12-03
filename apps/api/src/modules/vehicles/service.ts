import { randomUUID } from 'node:crypto';
import {
  vehicleCategories,
  vehicles,
  type RentFlowDatabase,
} from '@rentflow/database';
import type { Currency, Vehicle, VehicleStatus } from '@rentflow/shared';
import { desc, eq } from 'drizzle-orm';
import {
  AppError,
  isCheckViolation,
  isForeignKeyViolation,
  isUniqueViolation,
} from '../../errors.js';

type VehicleInput = {
  licensePlate: string;
  brand: string;
  model: string;
  year: number;
  dailyRate: number;
  currency?: Currency;
  status?: VehicleStatus;
  categoryId?: string;
  imageUrl?: string | null;
};

function toVehicle(vehicle: typeof vehicles.$inferSelect): Vehicle {
  return {
    id: vehicle.id,
    licensePlate: vehicle.licensePlate,
    brand: vehicle.brand,
    model: vehicle.model,
    year: vehicle.year,
    dailyRate: vehicle.dailyRate,
    currency: vehicle.currency,
    status: vehicle.status,
    categoryId: vehicle.categoryId,
    imageUrl: vehicle.imageUrl,
    createdAt: vehicle.createdAt,
  };
}

function normalizePlate(licensePlate: string): string {
  const plate = licensePlate.trim().toUpperCase();
  if (!plate)
    throw new AppError(400, 'VALIDATION_ERROR', 'License plate is required');
  return plate;
}

async function assertAssignableCategory(
  db: RentFlowDatabase,
  categoryId: string,
  currentId?: string,
): Promise<void> {
  const [category] = await db
    .select()
    .from(vehicleCategories)
    .where(eq(vehicleCategories.id, categoryId))
    .limit(1);
  if (!category) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Category not found');
  }
  if (category.status !== 'ACTIVE' && categoryId !== currentId) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Category is inactive');
  }
}

function translateVehicleError(error: unknown): never {
  if (error instanceof AppError) throw error;
  if (isUniqueViolation(error)) {
    throw new AppError(
      409,
      'LICENSE_PLATE_IN_USE',
      'License plate is already registered',
    );
  }
  if (isForeignKeyViolation(error)) {
    throw new AppError(
      409,
      'VEHICLE_IN_USE',
      'Vehicle has reservations and cannot be deleted',
    );
  }
  if (isCheckViolation(error)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Vehicle data is invalid');
  }
  throw error;
}

export async function listVehicles(
  db: RentFlowDatabase,
  status?: VehicleStatus,
): Promise<Vehicle[]> {
  const query = db.select().from(vehicles).orderBy(desc(vehicles.createdAt));
  const rows = status
    ? await query.where(eq(vehicles.status, status))
    : await query;
  return rows.map(toVehicle);
}

export async function getVehicle(
  db: RentFlowDatabase,
  id: string,
): Promise<Vehicle> {
  const [vehicle] = await db
    .select()
    .from(vehicles)
    .where(eq(vehicles.id, id))
    .limit(1);
  if (!vehicle) throw new AppError(404, 'NOT_FOUND', 'Vehicle not found');
  return toVehicle(vehicle);
}

export async function createVehicle(
  db: RentFlowDatabase,
  input: VehicleInput,
): Promise<Vehicle> {
  if (!input.categoryId) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Category is required');
  }
  if (input.currency !== 'DOP' && input.currency !== 'USD') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Currency must be DOP or USD');
  }
  await assertAssignableCategory(db, input.categoryId);
  try {
    const [vehicle] = await db
      .insert(vehicles)
      .values({
        id: randomUUID(),
        licensePlate: normalizePlate(input.licensePlate),
        brand: input.brand.trim(),
        model: input.model.trim(),
        year: input.year,
        dailyRate: input.dailyRate,
        currency: input.currency,
        status: input.status ?? 'AVAILABLE',
        categoryId: input.categoryId,
        imageUrl: input.imageUrl ?? null,
        createdAt: new Date().toISOString(),
      })
      .returning();

    if (!vehicle)
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not create vehicle');
    return toVehicle(vehicle);
  } catch (error) {
    translateVehicleError(error);
  }
}

export async function updateVehicle(
  db: RentFlowDatabase,
  id: string,
  patch: Partial<VehicleInput>,
): Promise<Vehicle> {
  const [existing] = await db
    .select()
    .from(vehicles)
    .where(eq(vehicles.id, id))
    .limit(1);
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Vehicle not found');
  if (patch.categoryId !== undefined) {
    await assertAssignableCategory(db, patch.categoryId, existing.categoryId);
  }

  try {
    const [vehicle] = await db
      .update(vehicles)
      .set({
        licensePlate:
          patch.licensePlate === undefined
            ? existing.licensePlate
            : normalizePlate(patch.licensePlate),
        brand: patch.brand?.trim() ?? existing.brand,
        model: patch.model?.trim() ?? existing.model,
        year: patch.year ?? existing.year,
        dailyRate: patch.dailyRate ?? existing.dailyRate,
        currency: patch.currency ?? existing.currency,
        status: patch.status ?? existing.status,
        categoryId: patch.categoryId ?? existing.categoryId,
        imageUrl:
          patch.imageUrl === undefined ? existing.imageUrl : patch.imageUrl,
      })
      .where(eq(vehicles.id, id))
      .returning();

    if (!vehicle)
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not update vehicle');
    return toVehicle(vehicle);
  } catch (error) {
    translateVehicleError(error);
  }
}

export async function deleteVehicle(
  db: RentFlowDatabase,
  id: string,
): Promise<void> {
  try {
    const deleted = await db
      .delete(vehicles)
      .where(eq(vehicles.id, id))
      .returning({ id: vehicles.id });
    if (deleted.length === 0)
      throw new AppError(404, 'NOT_FOUND', 'Vehicle not found');
  } catch (error) {
    translateVehicleError(error);
  }
}
