import { randomUUID } from 'node:crypto';
import {
  vehicleCategories,
  vehicles,
  type RentFlowDatabase,
} from '@rentflow/database';
import {
  defaultPage,
  defaultPageSize,
  type Currency,
  type Page,
  type Vehicle,
  type VehicleCatalogItem,
  type VehicleStatus,
} from '@rentflow/shared';
import { pageResult, rowTotal, type PageBounds } from '../../pagination.js';
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import {
  AppError,
  isCheckViolation,
  isForeignKeyViolation,
  isUniqueViolation,
} from '../../errors.js';
import { releaseHeldLicenses } from '../contracts/hold.js';
import type { ObjectStore } from '../media/object-store.js';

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

function storedImageUrl(imageUrl: string | null | undefined): string | null {
  if (imageUrl === undefined || imageUrl === null || imageUrl === '')
    return null;
  if (
    !imageUrl.startsWith('/api/v1/vehicles/') ||
    !imageUrl.includes('/image')
  ) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Vehicle image URL is invalid');
  }
  return imageUrl;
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
  page?: PageBounds,
): Promise<Vehicle[] | Page<Vehicle>> {
  const where = status ? eq(vehicles.status, status) : undefined;
  if (!page) {
    const rows = await db
      .select()
      .from(vehicles)
      .where(where)
      .orderBy(desc(vehicles.createdAt));
    return rows.map(toVehicle);
  }

  const [counted] = await db
    .select({ total: sql<number>`cast(count(*) as integer)` })
    .from(vehicles)
    .where(where);
  if (!counted) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Could not count vehicles');
  }
  const rows = await db
    .select()
    .from(vehicles)
    .where(where)
    .orderBy(desc(vehicles.createdAt))
    .limit(page.pageSize)
    .offset((page.page - 1) * page.pageSize);
  return pageResult(rows.map(toVehicle), page, rowTotal(counted.total));
}

function containsPattern(value: string): string {
  return `%${value.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

function integerCount(value: unknown): number {
  if (typeof value === 'number' && Number.isInteger(value)) return value;
  if (typeof value === 'string' && /^\d+$/.test(value)) return Number(value);
  throw new AppError(500, 'INTERNAL_ERROR', 'Could not count vehicles');
}

export async function listVehicleCatalog(
  db: RentFlowDatabase,
  input: {
    q?: string;
    categoryId?: string;
    page?: string;
    pageSize?: string;
  },
): Promise<Page<VehicleCatalogItem>> {
  const page = input.page ? Number(input.page) : defaultPage;
  const pageSize = input.pageSize ? Number(input.pageSize) : defaultPageSize;
  const needle = input.q?.trim() ?? '';
  const filters = [eq(vehicles.status, 'AVAILABLE')];
  if (input.categoryId) {
    filters.push(eq(vehicles.categoryId, input.categoryId));
  }
  if (needle) {
    const pattern = containsPattern(needle);
    const match = or(
      ilike(vehicles.brand, pattern),
      ilike(vehicles.model, pattern),
      ilike(vehicleCategories.name, pattern),
    );
    if (!match) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not search vehicles');
    }
    filters.push(match);
  }
  const where = and(...filters);
  if (!where) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Could not list vehicles');
  }

  const [counted] = await db
    .select({ value: sql<number>`cast(count(*) as integer)` })
    .from(vehicles)
    .innerJoin(vehicleCategories, eq(vehicles.categoryId, vehicleCategories.id))
    .where(where);
  if (!counted) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Could not count vehicles');
  }

  const rows = await db
    .select({
      vehicle: vehicles,
      categoryName: vehicleCategories.name,
    })
    .from(vehicles)
    .innerJoin(vehicleCategories, eq(vehicles.categoryId, vehicleCategories.id))
    .where(where)
    .orderBy(desc(vehicles.createdAt), desc(vehicles.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return {
    items: rows.map((row) => ({
      ...toVehicle(row.vehicle),
      categoryName: row.categoryName,
    })),
    page,
    pageSize,
    total: integerCount(counted.value),
  };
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
        imageUrl: storedImageUrl(input.imageUrl),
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
  store: ObjectStore,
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
          patch.imageUrl === undefined
            ? existing.imageUrl
            : storedImageUrl(patch.imageUrl),
      })
      .where(eq(vehicles.id, id))
      .returning();

    if (!vehicle)
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not update vehicle');
    await releaseHeldLicenses(
      db,
      store,
      vehicle.id,
      existing.status,
      vehicle.status,
    );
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
