import { randomUUID } from 'node:crypto';
import {
  reservations,
  users,
  type RentFlowDatabase,
} from '@rentflow/database';
import type { PublicUser, UserRole } from '@rentflow/shared';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import {
  AppError,
  isCheckViolation,
  isForeignKeyViolation,
  isUniqueViolation,
} from '../../errors.js';
import { hashPassword } from '../../security/password.js';
import { toPublicUser } from '../auth/service.js';
import { assertStaffSlot } from '../billing/service.js';
import { userHasHeldLicense, userHasOpenRental } from '../contracts/hold.js';
import type { ObjectStore } from '../media/object-store.js';
import { removeStoredImage } from '../media/storage.js';
import { pageResult, rowTotal, type PageBounds } from '../../pagination.js';
import type { Page } from '@rentflow/shared';

const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export type ManagedUserInput = {
  fullName: string;
  email: string;
  password: string;
  phone?: string | null;
  role?: UserRole;
};

export type ManagedUserPatch = {
  fullName?: string;
  email?: string;
  password?: string;
  phone?: string | null;
  role?: UserRole;
  documentUrl?: string | null;
};

function cleanName(value: string): string {
  const fullName = value.trim();
  if (!fullName || fullName.length > 200) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Full name is required');
  }
  return fullName;
}

function cleanEmail(value: string): string {
  const email = value.trim().toLowerCase();
  if (!emailPattern.test(email) || email.length > 254) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Email is invalid');
  }
  return email;
}

function cleanPhone(
  value: string | null | undefined,
): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const phone = value.trim();
  if (!phone) return null;
  if (phone.length > 32) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Phone is too long');
  }
  return phone;
}

function cleanPassword(value: string): string {
  if (value.length < 8 || value.length > 128) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Password must be at least 8 characters',
    );
  }
  return value;
}

function translateUserError(error: unknown): never {
  if (error instanceof AppError) throw error;
  if (isUniqueViolation(error)) {
    throw new AppError(409, 'EMAIL_IN_USE', 'Email is already registered');
  }
  if (isForeignKeyViolation(error)) {
    throw new AppError(
      409,
      'USER_IN_USE',
      'User has reservations and cannot be deleted',
    );
  }
  if (isCheckViolation(error)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'User data is invalid');
  }
  throw error;
}

export async function clientRentedFromAgency(
  db: RentFlowDatabase,
  userId: string,
  agencyId: string,
): Promise<boolean> {
  const [row] = await db
    .select({ id: reservations.id })
    .from(reservations)
    .where(
      and(eq(reservations.userId, userId), eq(reservations.agencyId, agencyId)),
    )
    .limit(1);
  return Boolean(row);
}

export async function listStaff(
  db: RentFlowDatabase,
  agencyId: string,
  page?: PageBounds,
): Promise<PublicUser[] | Page<PublicUser>> {
  const where = and(
    eq(users.agencyId, agencyId),
    inArray(users.role, ['AGENCY', 'STAFF']),
  );
  if (!page) {
    const rows = await db
      .select()
      .from(users)
      .where(where)
      .orderBy(desc(users.createdAt));
    return rows.map(toPublicUser);
  }

  const [counted] = await db
    .select({ total: sql<number>`cast(count(*) as integer)` })
    .from(users)
    .where(where);
  if (!counted) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Could not count users');
  }
  const rows = await db
    .select()
    .from(users)
    .where(where)
    .orderBy(desc(users.createdAt))
    .limit(page.pageSize)
    .offset((page.page - 1) * page.pageSize);
  return pageResult(rows.map(toPublicUser), page, rowTotal(counted.total));
}

export async function listAgencyClients(
  db: RentFlowDatabase,
  agencyId: string,
  page?: PageBounds,
): Promise<PublicUser[] | Page<PublicUser>> {
  const rented = db
    .select({ userId: reservations.userId })
    .from(reservations)
    .where(eq(reservations.agencyId, agencyId));
  const where = and(eq(users.role, 'CLIENT'), inArray(users.id, rented));
  if (!page) {
    const rows = await db
      .select()
      .from(users)
      .where(where)
      .orderBy(desc(users.createdAt));
    return rows.map(toPublicUser);
  }

  const [counted] = await db
    .select({ total: sql<number>`cast(count(*) as integer)` })
    .from(users)
    .where(where);
  if (!counted) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Could not count users');
  }
  const rows = await db
    .select()
    .from(users)
    .where(where)
    .orderBy(desc(users.createdAt))
    .limit(page.pageSize)
    .offset((page.page - 1) * page.pageSize);
  return pageResult(rows.map(toPublicUser), page, rowTotal(counted.total));
}

export async function getOfficeUser(
  db: RentFlowDatabase,
  agencyId: string,
  id: string,
): Promise<PublicUser> {
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
  if (user.role === 'CLIENT') {
    if (!(await clientRentedFromAgency(db, user.id, agencyId))) {
      throw new AppError(404, 'NOT_FOUND', 'User not found');
    }
    return toPublicUser(user);
  }
  if (user.agencyId !== agencyId) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }
  return toPublicUser(user);
}

export async function createManagedUser(
  db: RentFlowDatabase,
  agencyId: string,
  input: ManagedUserInput,
): Promise<PublicUser> {
  if (
    input.role === 'CLIENT' ||
    input.role === 'AGENCY' ||
    input.role === 'OWNER'
  ) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'You do not have access to this resource',
    );
  }
  await assertStaffSlot(db, agencyId);
  const fullName = cleanName(input.fullName);
  const email = cleanEmail(input.email);
  const password = cleanPassword(input.password);
  const phone = cleanPhone(input.phone) ?? null;

  try {
    const [user] = await db
      .insert(users)
      .values({
        id: randomUUID(),
        fullName,
        email,
        passwordHash: await hashPassword(password),
        role: 'STAFF',
        agencyId,
        phone,
        createdAt: new Date().toISOString(),
      })
      .returning();

    if (!user)
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not create user');
    return toPublicUser(user);
  } catch (error) {
    translateUserError(error);
  }
}

export async function updateManagedUser(
  db: RentFlowDatabase,
  agencyId: string,
  id: string,
  patch: ManagedUserPatch,
): Promise<PublicUser> {
  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  if (!existing || existing.agencyId !== agencyId || existing.role === 'CLIENT') {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }
  if (patch.role === 'CLIENT' || patch.role === 'AGENCY') {
    throw new AppError(
      403,
      'FORBIDDEN',
      'You do not have access to this resource',
    );
  }
  if (existing.role === 'AGENCY' && patch.role === 'STAFF') {
    throw new AppError(
      403,
      'FORBIDDEN',
      'You do not have access to this resource',
    );
  }

  const fullName =
    patch.fullName === undefined
      ? existing.fullName
      : cleanName(patch.fullName);
  const email =
    patch.email === undefined ? existing.email : cleanEmail(patch.email);
  const phone =
    patch.phone === undefined
      ? existing.phone
      : (cleanPhone(patch.phone) ?? null);
  const passwordHash =
    patch.password === undefined
      ? existing.passwordHash
      : await hashPassword(cleanPassword(patch.password));
  const documentUrl =
    patch.documentUrl === undefined ? existing.documentUrl : patch.documentUrl;
  const revoke = patch.password !== undefined;

  try {
    const [user] = await db
      .update(users)
      .set({
        fullName,
        email,
        phone,
        passwordHash,
        documentUrl,
        ...(revoke ? { tokenVersion: sql`${users.tokenVersion} + 1` } : {}),
        ...(patch.password !== undefined
          ? { failedLoginCount: 0, lockedUntil: null }
          : {}),
      })
      .where(eq(users.id, id))
      .returning();

    if (!user)
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not update user');
    return toPublicUser(user);
  } catch (error) {
    translateUserError(error);
  }
}

export async function closeClientAccount(
  db: RentFlowDatabase,
  store: ObjectStore,
  userId: string,
): Promise<void> {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');

  if (
    (await userHasOpenRental(db, userId)) ||
    (await userHasHeldLicense(db, store, userId))
  ) {
    throw new AppError(
      409,
      'ACCOUNT_IN_USE',
      'Account cannot be closed while a rental is open or a license is held',
    );
  }

  await removeStoredImage(store, 'documents', userId);
  await db
    .update(users)
    .set({
      fullName: 'Closed account',
      email: `closed-${userId}@rentflow.invalid`,
      phone: null,
      passwordHash: await hashPassword(randomUUID()),
      documentUrl: null,
    })
    .where(eq(users.id, userId));
}

export async function deleteManagedUser(
  db: RentFlowDatabase,
  agencyId: string,
  id: string,
  actorId: string,
): Promise<void> {
  if (id === actorId) {
    throw new AppError(
      409,
      'CANNOT_DELETE_SELF',
      'You cannot delete your own account',
    );
  }

  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  if (!existing || existing.agencyId !== agencyId || existing.role === 'CLIENT') {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }
  if (existing.role === 'AGENCY') {
    throw new AppError(
      403,
      'FORBIDDEN',
      'You do not have access to this resource',
    );
  }

  try {
    const deleted = await db
      .delete(users)
      .where(eq(users.id, id))
      .returning({ id: users.id });
    if (deleted.length === 0) {
      throw new AppError(404, 'NOT_FOUND', 'User not found');
    }
  } catch (error) {
    translateUserError(error);
  }
}
