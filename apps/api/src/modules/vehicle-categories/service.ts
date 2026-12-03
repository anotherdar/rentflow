import { randomUUID } from 'node:crypto';
import {
  vehicleCategories,
  vehicles,
  type RentFlowDatabase,
} from '@rentflow/database';
import type { VehicleCategory, VehicleCategoryStatus } from '@rentflow/shared';
import { asc, eq, sql } from 'drizzle-orm';
import { AppError, isCheckViolation, isUniqueViolation } from '../../errors.js';

type CategoryInput = {
  name?: string;
  description?: string;
  status?: VehicleCategoryStatus;
};

function readName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 80) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Category name is invalid');
  }
  return trimmed;
}

function readDescription(description: string | undefined): string {
  const trimmed = (description ?? '').trim();
  if (trimmed.length > 240) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Category description is invalid',
    );
  }
  return trimmed;
}

function translateCategoryError(error: unknown): never {
  if (error instanceof AppError) throw error;
  if (isUniqueViolation(error)) {
    throw new AppError(
      409,
      'CATEGORY_NAME_IN_USE',
      'A category with this name already exists',
    );
  }
  if (isCheckViolation(error)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Category data is invalid');
  }
  throw error;
}

function vehicleCount(db: RentFlowDatabase, categoryId: string): number {
  const row = db
    .select({ value: sql<number>`cast(count(*) as integer)` })
    .from(vehicles)
    .where(eq(vehicles.categoryId, categoryId))
    .get();
  return Number(row?.value ?? 0);
}

export function listVehicleCategories(db: RentFlowDatabase): VehicleCategory[] {
  const rows = db
    .select({
      id: vehicleCategories.id,
      name: vehicleCategories.name,
      description: vehicleCategories.description,
      status: vehicleCategories.status,
      createdAt: vehicleCategories.createdAt,
      vehicleCount: sql<number>`cast(count(${vehicles.id}) as integer)`,
    })
    .from(vehicleCategories)
    .leftJoin(vehicles, eq(vehicles.categoryId, vehicleCategories.id))
    .groupBy(
      vehicleCategories.id,
      vehicleCategories.name,
      vehicleCategories.description,
      vehicleCategories.status,
      vehicleCategories.createdAt,
    )
    .orderBy(asc(vehicleCategories.name))
    .all();

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    status: row.status,
    createdAt: row.createdAt,
    vehicleCount: Number(row.vehicleCount),
  }));
}

export function createVehicleCategory(
  db: RentFlowDatabase,
  input: CategoryInput,
): VehicleCategory {
  if (input.name === undefined) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Category name is invalid');
  }
  try {
    const created = db
      .insert(vehicleCategories)
      .values({
        id: randomUUID(),
        name: readName(input.name),
        description: readDescription(input.description),
        status: input.status ?? 'ACTIVE',
        createdAt: new Date().toISOString(),
      })
      .returning()
      .get();
    if (!created) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not create category');
    }
    return { ...created, vehicleCount: 0 };
  } catch (error) {
    translateCategoryError(error);
  }
}

export function updateVehicleCategory(
  db: RentFlowDatabase,
  id: string,
  patch: CategoryInput,
): VehicleCategory {
  const existing = db
    .select()
    .from(vehicleCategories)
    .where(eq(vehicleCategories.id, id))
    .get();
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Category not found');

  try {
    const updated = db
      .update(vehicleCategories)
      .set({
        name: patch.name === undefined ? existing.name : readName(patch.name),
        description:
          patch.description === undefined
            ? existing.description
            : readDescription(patch.description),
        status: patch.status ?? existing.status,
      })
      .where(eq(vehicleCategories.id, id))
      .returning()
      .get();
    if (!updated) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not update category');
    }
    return { ...updated, vehicleCount: vehicleCount(db, id) };
  } catch (error) {
    translateCategoryError(error);
  }
}

export function deleteVehicleCategory(db: RentFlowDatabase, id: string): void {
  const existing = db
    .select()
    .from(vehicleCategories)
    .where(eq(vehicleCategories.id, id))
    .get();
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Category not found');
  if (vehicleCount(db, id) > 0) {
    throw new AppError(
      409,
      'CATEGORY_IN_USE',
      'Category is assigned to vehicles',
    );
  }

  const result = db
    .delete(vehicleCategories)
    .where(eq(vehicleCategories.id, id))
    .run();
  if (result.changes === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Category not found');
  }
}
