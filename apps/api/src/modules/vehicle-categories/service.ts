import { randomUUID } from 'node:crypto';
import {
  vehicleCategories,
  vehicles,
  type RentFlowDatabase,
} from '@rentflow/database';
import type {
  ActiveVehicleCategory,
  Page,
  VehicleCategory,
  VehicleCategoryStatus,
} from '@rentflow/shared';
import { and, asc, eq, sql } from 'drizzle-orm';
import { AppError, isCheckViolation, isUniqueViolation } from '../../errors.js';
import { pageResult, rowTotal, type PageBounds } from '../../pagination.js';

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

async function vehicleCount(
  db: RentFlowDatabase,
  categoryId: string,
): Promise<number> {
  const [row] = await db
    .select({ value: sql<number>`cast(count(*) as integer)` })
    .from(vehicles)
    .where(eq(vehicles.categoryId, categoryId));
  if (!row) {
    throw new AppError(
      500,
      'INTERNAL_ERROR',
      'Could not count vehicles in category',
    );
  }
  return integerCount(row.value);
}

function integerCount(value: unknown): number {
  if (typeof value === 'number' && Number.isInteger(value)) return value;
  if (typeof value === 'string' && /^\d+$/.test(value)) return Number(value);
  throw new AppError(
    500,
    'INTERNAL_ERROR',
    'Could not count vehicles in category',
  );
}

export async function listActiveVehicleCategories(
  db: RentFlowDatabase,
  agencyId?: string,
): Promise<ActiveVehicleCategory[]> {
  if (agencyId) {
    return db
      .select({
        id: vehicleCategories.id,
        name: vehicleCategories.name,
      })
      .from(vehicleCategories)
      .where(
        and(
          eq(vehicleCategories.status, 'ACTIVE'),
          eq(vehicleCategories.agencyId, agencyId),
        ),
      )
      .orderBy(asc(vehicleCategories.name));
  }

  const rows = await db
    .select({
      name: vehicleCategories.name,
    })
    .from(vehicleCategories)
    .where(eq(vehicleCategories.status, 'ACTIVE'))
    .orderBy(asc(vehicleCategories.name));
  const seen = new Set<string>();
  const distinct: ActiveVehicleCategory[] = [];
  for (const row of rows) {
    const key = row.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    distinct.push({ id: row.name, name: row.name });
  }
  return distinct;
}

function categoryRows(db: RentFlowDatabase, agencyId: string) {
  return db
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
    .where(eq(vehicleCategories.agencyId, agencyId))
    .groupBy(
      vehicleCategories.id,
      vehicleCategories.name,
      vehicleCategories.description,
      vehicleCategories.status,
      vehicleCategories.createdAt,
    )
    .orderBy(asc(vehicleCategories.name));
}

function toCategory(row: {
  id: string;
  name: string;
  description: string;
  status: VehicleCategoryStatus;
  createdAt: string;
  vehicleCount: number;
}): VehicleCategory {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    status: row.status,
    createdAt: row.createdAt,
    vehicleCount: integerCount(row.vehicleCount),
  };
}

export async function listVehicleCategories(
  db: RentFlowDatabase,
  agencyId: string,
  page?: PageBounds,
): Promise<VehicleCategory[] | Page<VehicleCategory>> {
  if (!page) {
    const rows = await categoryRows(db, agencyId);
    return rows.map(toCategory);
  }

  const [counted] = await db
    .select({ total: sql<number>`cast(count(*) as integer)` })
    .from(vehicleCategories)
    .where(eq(vehicleCategories.agencyId, agencyId));
  if (!counted) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Could not count categories');
  }
  const rows = await categoryRows(db, agencyId)
    .limit(page.pageSize)
    .offset((page.page - 1) * page.pageSize);
  return pageResult(rows.map(toCategory), page, rowTotal(counted.total));
}

export async function createVehicleCategory(
  db: RentFlowDatabase,
  agencyId: string,
  input: CategoryInput,
): Promise<VehicleCategory> {
  if (input.name === undefined) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Category name is invalid');
  }
  try {
    const [created] = await db
      .insert(vehicleCategories)
      .values({
        id: randomUUID(),
        agencyId,
        name: readName(input.name),
        description: readDescription(input.description),
        status: input.status ?? 'ACTIVE',
        createdAt: new Date().toISOString(),
      })
      .returning();
    if (!created) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not create category');
    }
    return { ...created, vehicleCount: 0 };
  } catch (error) {
    translateCategoryError(error);
  }
}

export async function updateVehicleCategory(
  db: RentFlowDatabase,
  agencyId: string,
  id: string,
  patch: CategoryInput,
): Promise<VehicleCategory> {
  const [existing] = await db
    .select()
    .from(vehicleCategories)
    .where(eq(vehicleCategories.id, id))
    .limit(1);
  if (!existing || existing.agencyId !== agencyId) {
    throw new AppError(404, 'NOT_FOUND', 'Category not found');
  }

  try {
    const [updated] = await db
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
      .returning();
    if (!updated) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not update category');
    }
    return { ...updated, vehicleCount: await vehicleCount(db, id) };
  } catch (error) {
    translateCategoryError(error);
  }
}

export async function deleteVehicleCategory(
  db: RentFlowDatabase,
  agencyId: string,
  id: string,
): Promise<void> {
  const [existing] = await db
    .select()
    .from(vehicleCategories)
    .where(eq(vehicleCategories.id, id))
    .limit(1);
  if (!existing || existing.agencyId !== agencyId) {
    throw new AppError(404, 'NOT_FOUND', 'Category not found');
  }
  if ((await vehicleCount(db, id)) > 0) {
    throw new AppError(
      409,
      'CATEGORY_IN_USE',
      'Category is assigned to vehicles',
    );
  }

  const deleted = await db
    .delete(vehicleCategories)
    .where(eq(vehicleCategories.id, id))
    .returning({ id: vehicleCategories.id });
  if (deleted.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Category not found');
  }
}
