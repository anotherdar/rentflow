import { randomUUID } from 'node:crypto';
import { users, type RentFlowDatabase } from '@rentflow/database';
import type { PublicUser } from '@rentflow/shared';
import { eq, sql } from 'drizzle-orm';
import { AppError, isUniqueViolation } from '../../errors.js';
import { hashPassword, verifyPassword } from '../../security/password.js';

const maxFailedLogins = 5;
const loginLockMs = 15 * 60 * 1000;

let dummyPasswordHash: Promise<string> | undefined;

function loginLocked(lockedUntil: string | null, now: string): boolean {
  return lockedUntil !== null && lockedUntil > now;
}

function missingUserHash(): Promise<string> {
  dummyPasswordHash ??= hashPassword('rentflow-missing-user');
  return dummyPasswordHash;
}

type RegisterInput = {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  privacyAccepted: true;
};

export function toPublicUser(user: typeof users.$inferSelect): PublicUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    agencyId: user.agencyId,
    phone: user.phone,
    documentUrl: user.documentUrl,
    createdAt: user.createdAt,
  };
}

export async function registerUser(
  db: RentFlowDatabase,
  input: RegisterInput,
): Promise<PublicUser> {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  if (!fullName) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Full name is required');
  }

  try {
    const [user] = await db
      .insert(users)
      .values({
        id: randomUUID(),
        fullName,
        email,
        passwordHash: await hashPassword(input.password),
        role: 'CLIENT',
        agencyId: null,
        phone: input.phone?.trim() || null,
        privacyAcceptedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      })
      .returning();

    if (!user) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not create user');
    }

    return toPublicUser(user);
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isUniqueViolation(error)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Could not create account');
    }
    throw error;
  }
}

export async function loginUser(
  db: RentFlowDatabase,
  input: { email: string; password: string },
): Promise<PublicUser> {
  const email = input.email.trim().toLowerCase();
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  const valid = user
    ? await verifyPassword(user.passwordHash, input.password)
    : await verifyPassword(await missingUserHash(), input.password);
  const now = new Date().toISOString();

  if (
    !user ||
    !valid ||
    loginLocked(user.lockedUntil, now) ||
    user.suspendedAt
  ) {
    if (user && !loginLocked(user.lockedUntil, now) && !user.suspendedAt) {
      const failedLoginCount =
        user.lockedUntil !== null && user.lockedUntil <= now
          ? 1
          : user.failedLoginCount + 1;
      await db
        .update(users)
        .set({
          failedLoginCount,
          lockedUntil:
            failedLoginCount >= maxFailedLogins
              ? new Date(Date.now() + loginLockMs).toISOString()
              : null,
        })
        .where(eq(users.id, user.id));
    }
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  if (user.failedLoginCount !== 0 || user.lockedUntil !== null) {
    await db
      .update(users)
      .set({ failedLoginCount: 0, lockedUntil: null })
      .where(eq(users.id, user.id));
  }

  return toPublicUser(user);
}

export async function updateProfile(
  db: RentFlowDatabase,
  userId: string,
  input: { fullName: string },
): Promise<PublicUser> {
  const fullName = input.fullName.trim();
  if (!fullName) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Full name is required');
  }

  const [updated] = await db
    .update(users)
    .set({ fullName })
    .where(eq(users.id, userId))
    .returning();

  if (!updated) throw new AppError(404, 'NOT_FOUND', 'User not found');
  return toPublicUser(updated);
}

export async function changePassword(
  db: RentFlowDatabase,
  userId: string,
  input: { currentPassword: string; newPassword: string },
): Promise<{ id: string; role: PublicUser['role']; tokenVersion: number }> {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');

  const valid = await verifyPassword(user.passwordHash, input.currentPassword);
  if (!valid) {
    throw new AppError(
      400,
      'INVALID_CREDENTIALS',
      'Current password is incorrect',
    );
  }

  const [updated] = await db
    .update(users)
    .set({
      passwordHash: await hashPassword(input.newPassword),
      tokenVersion: sql`${users.tokenVersion} + 1`,
      failedLoginCount: 0,
      lockedUntil: null,
    })
    .where(eq(users.id, userId))
    .returning({
      id: users.id,
      role: users.role,
      tokenVersion: users.tokenVersion,
    });
  if (!updated) throw new AppError(404, 'NOT_FOUND', 'User not found');
  return updated;
}

export async function bumpTokenVersion(
  db: RentFlowDatabase,
  userId: string,
): Promise<void> {
  await db
    .update(users)
    .set({ tokenVersion: sql`${users.tokenVersion} + 1` })
    .where(eq(users.id, userId));
}

export async function tokenClaims(
  db: RentFlowDatabase,
  userId: string,
): Promise<{ sub: string; role: PublicUser['role']; tv: number }> {
  const [user] = await db
    .select({
      id: users.id,
      role: users.role,
      tokenVersion: users.tokenVersion,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
  return { sub: user.id, role: user.role, tv: user.tokenVersion };
}
