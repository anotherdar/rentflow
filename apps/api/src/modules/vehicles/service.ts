import { randomUUID } from 'node:crypto';
import {
  vehicleCategories,
  vehicles,
  type RentFlowDatabase,
} from '@rentflow/database';
import type { Vehicle, VehicleStatus } from '@rentflow/shared';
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

function assertAssignableCategory(
  db: RentFlowDatabase,
  categoryId: string,
  currentId?: string,
): void {
  const category = db
    .select()
    .from(vehicleCategories)
    .where(eq(vehicleCategories.id, categoryId))
    .get();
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

export function listVehicles(
  db: RentFlowDatabase,
  status?: VehicleStatus,
): Vehicle[] {
  const query = db.select().from(vehicles).orderBy(desc(vehicles.createdAt));
  const rows = status
    ? query.where(eq(vehicles.status, status)).all()
    : query.all();
  return rows.map(toVehicle);
}

export function getVehicle(db: RentFlowDatabase, id: string): Vehicle {
  const vehicle = db.select().from(vehicles).where(eq(vehicles.id, id)).get();
  if (!vehicle) throw new AppError(404, 'NOT_FOUND', 'Vehicle not found');
  return toVehicle(vehicle);
}

export function createVehicle(
  db: RentFlowDatabase,
  input: VehicleInput,
): Vehicle {
  if (!input.categoryId) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Category is required');
  }
  assertAssignableCategory(db, input.categoryId);
  try {
    const vehicle = db
      .insert(vehicles)
      .values({
        id: randomUUID(),
        licensePlate: normalizePlate(input.licensePlate),
        brand: input.brand.trim(),
        model: input.model.trim(),
        year: input.year,
        dailyRate: input.dailyRate,
        status: input.status ?? 'AVAILABLE',
        categoryId: input.categoryId,
        imageUrl: input.imageUrl ?? null,
        createdAt: new Date().toISOString(),
      })
      .returning()
      .get();

    if (!vehicle)
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not create vehicle');
    return toVehicle(vehicle);
  } catch (error) {
    translateVehicleError(error);
  }
}

export function updateVehicle(
  db: RentFlowDatabase,
  id: string,
  patch: Partial<VehicleInput>,
): Vehicle {
  const existing = db.select().from(vehicles).where(eq(vehicles.id, id)).get();
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Vehicle not found');
  if (patch.categoryId !== undefined) {
    assertAssignableCategory(db, patch.categoryId, existing.categoryId);
  }

  try {
    const vehicle = db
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
        status: patch.status ?? existing.status,
        categoryId: patch.categoryId ?? existing.categoryId,
        imageUrl:
          patch.imageUrl === undefined ? existing.imageUrl : patch.imageUrl,
      })
      .where(eq(vehicles.id, id))
      .returning()
      .get();

    if (!vehicle)
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not update vehicle');
    return toVehicle(vehicle);
  } catch (error) {
    translateVehicleError(error);
  }
}

export function deleteVehicle(db: RentFlowDatabase, id: string): void {
  try {
    const result = db.delete(vehicles).where(eq(vehicles.id, id)).run();
    if (result.changes === 0)
      throw new AppError(404, 'NOT_FOUND', 'Vehicle not found');
  } catch (error) {
    translateVehicleError(error);
  }
}
