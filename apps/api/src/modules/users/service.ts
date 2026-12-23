import { randomUUID } from 'node:crypto';
import { users, type RentFlowDatabase } from '@rentflow/database';
import { userRoles, type PublicUser, type UserRole } from '@rentflow/shared';
import { eq, sql } from 'drizzle-orm';
import {
  AppError,
  isCheckViolation,
  isForeignKeyViolation,
  isUniqueViolation,
} from '../../errors.js';
import { hashPassword } from '../../security/password.js';
import { toPublicUser } from '../auth/service.js';
import { userHasHeldLicense, userHasOpenRental } from '../contracts/hold.js';
import type { ObjectStore } from '../media/object-store.js';
import { removeStoredImage } from '../media/storage.js';

const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export type ManagedUserInput = {
  fullName: string;
  email: string;
  password: string;
  phone?: string | null;
  role: UserRole;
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

function cleanRole(value: string): UserRole {
  if (!userRoles.includes(value as UserRole)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Role is invalid');
  }
  return value as UserRole;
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

export async function createManagedUser(
  db: RentFlowDatabase,
  input: ManagedUserInput,
): Promise<PublicUser> {
  const fullName = cleanName(input.fullName);
  const email = cleanEmail(input.email);
  const password = cleanPassword(input.password);
  const role = cleanRole(input.role);
  const phone = cleanPhone(input.phone) ?? null;

  try {
    const [user] = await db
      .insert(users)
      .values({
        id: randomUUID(),
        fullName,
        email,
        passwordHash: await hashPassword(password),
        role,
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
  id: string,
  patch: ManagedUserPatch,
): Promise<PublicUser> {
  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'User not found');

  const fullName =
    patch.fullName === undefined
      ? existing.fullName
      : cleanName(patch.fullName);
  const email =
    patch.email === undefined ? existing.email : cleanEmail(patch.email);
  const role = patch.role === undefined ? existing.role : cleanRole(patch.role);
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
  const revoke =
    patch.password !== undefined ||
    (patch.role !== undefined && patch.role !== existing.role);

  try {
    const [user] = await db
      .update(users)
      .set({
        fullName,
        email,
        role,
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
