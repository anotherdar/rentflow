import { randomUUID } from 'node:crypto';
import {
  agencies,
  rentalTerms,
  users,
  type RentFlowDatabase,
} from '@rentflow/database';
import {
  isAgencySlug,
  slugFromAgencyName,
  type AgencyListItem,
  type AgencyProfile,
  type PublicUser,
  utcToday,
} from '@rentflow/shared';
import { asc, eq, sql } from 'drizzle-orm';
import { AppError, isUniqueViolation } from '../../errors.js';
import { hashPassword } from '../../security/password.js';
import { toPublicUser } from '../auth/service.js';
import type { ObjectStore } from '../media/object-store.js';
import { findStoredImage, writeStoredImage } from '../media/storage.js';

export const defaultRentalTermsBody =
  'Incluye kilometraje ilimitado, cobertura básica (deducible de $500) y asistencia en carretera para {{dates}}.\n\nDevuelve el vehículo con al menos 20% de batería para evitar un cargo de $25.';

const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export type AgencySignupInput = {
  name: string;
  slug?: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  hours: string;
  fullName: string;
  loginEmail: string;
  password: string;
  principalPhone?: string;
};

export type AgencyPatch = {
  name?: string;
  slug?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  hours?: string;
};

function requiredText(value: string, label: string, max: number): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) {
    throw new AppError(400, 'VALIDATION_ERROR', `${label} is invalid`);
  }
  return trimmed;
}

function requiredEmail(value: string, label: string): string {
  const email = value.trim().toLowerCase();
  if (!emailPattern.test(email) || email.length > 254) {
    throw new AppError(400, 'VALIDATION_ERROR', `${label} is invalid`);
  }
  return email;
}

function toListItem(row: typeof agencies.$inferSelect): AgencyListItem {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    city: row.city,
    logoUrl: row.logoUrl,
  };
}

function toProfile(row: typeof agencies.$inferSelect): AgencyProfile {
  return {
    ...toListItem(row),
    phone: row.phone,
    email: row.email,
    address: row.address,
    hours: row.hours,
  };
}

function logoPath(slug: string): string {
  return `/api/v1/agencies/${slug}/logo`;
}

async function slugTaken(
  db: RentFlowDatabase,
  slug: string,
  exceptId?: string,
): Promise<boolean> {
  const [row] = await db
    .select({ id: agencies.id })
    .from(agencies)
    .where(eq(agencies.slug, slug))
    .limit(1);
  if (!row) return false;
  return row.id !== exceptId;
}

export async function allocateSlug(
  db: RentFlowDatabase,
  name: string,
  requested?: string,
  exceptId?: string,
): Promise<string> {
  const base = requested?.trim()
    ? requested.trim().toLowerCase()
    : slugFromAgencyName(name);
  if (!isAgencySlug(base)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Slug is invalid');
  }
  if (!(await slugTaken(db, base, exceptId))) return base;
  if (requested?.trim()) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Slug is already registered');
  }
  for (let n = 2; n < 1000; n += 1) {
    const suffix = `-${n}`;
    const candidate = `${base.slice(0, 80 - suffix.length)}${suffix}`;
    if (!(await slugTaken(db, candidate, exceptId))) return candidate;
  }
  throw new AppError(400, 'VALIDATION_ERROR', 'Slug is already registered');
}

export async function listAgencies(
  db: RentFlowDatabase,
): Promise<AgencyListItem[]> {
  const rows = await db
    .select()
    .from(agencies)
    .where(eq(agencies.status, 'ACTIVE'))
    .orderBy(
      sql`CASE WHEN EXISTS (
        SELECT 1 FROM agency_campaigns c
        WHERE c.agency_id = ${agencies.id}
          AND c.starts_at <= ${utcToday()}
          AND c.ends_at >= ${utcToday()}
      ) THEN 0 ELSE 1 END`,
      asc(agencies.name),
    );
  return rows.map(toListItem);
}

export async function getAgencyBySlug(
  db: RentFlowDatabase,
  slug: string,
): Promise<AgencyProfile> {
  const [row] = await db
    .select()
    .from(agencies)
    .where(eq(agencies.slug, slug))
    .limit(1);
  if (!row || row.status !== 'ACTIVE') {
    throw new AppError(404, 'NOT_FOUND', 'Agency not found');
  }
  return toProfile(row);
}

export async function getAgencyById(
  db: RentFlowDatabase,
  id: string,
): Promise<AgencyProfile> {
  const [row] = await db
    .select()
    .from(agencies)
    .where(eq(agencies.id, id))
    .limit(1);
  if (!row) throw new AppError(404, 'NOT_FOUND', 'Agency not found');
  return toProfile(row);
}

export async function registerAgency(
  db: RentFlowDatabase,
  input: AgencySignupInput,
): Promise<PublicUser> {
  const name = requiredText(input.name, 'Agency name', 120);
  const phone = requiredText(input.phone, 'Phone', 32);
  const email = requiredEmail(input.email, 'Agency email');
  const address = requiredText(input.address, 'Address', 200);
  const city = requiredText(input.city, 'City', 80);
  const hours = requiredText(input.hours, 'Hours', 500);
  const fullName = requiredText(input.fullName, 'Full name', 200);
  const loginEmail = requiredEmail(input.loginEmail, 'Email');
  if (input.password.length < 8 || input.password.length > 128) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Password must be at least 8 characters',
    );
  }
  const slug = await allocateSlug(db, name, input.slug);
  const createdAt = new Date().toISOString();
  const agencyId = randomUUID();
  const userId = randomUUID();

  try {
    await db.transaction(async (tx) => {
      await tx.insert(agencies).values({
        id: agencyId,
        name,
        slug,
        phone,
        email,
        address,
        city,
        hours,
        logoUrl: '',
        createdAt,
      });
      await tx.insert(users).values({
        id: userId,
        fullName,
        email: loginEmail,
        passwordHash: await hashPassword(input.password),
        role: 'AGENCY',
        agencyId,
        phone: input.principalPhone?.trim() || null,
        privacyAcceptedAt: createdAt,
        createdAt,
      });
      await tx.insert(rentalTerms).values({
        id: randomUUID(),
        agencyId,
        body: defaultRentalTermsBody,
        updatedAt: createdAt,
      });
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isUniqueViolation(error)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Could not create agency');
    }
    throw error;
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!user) throw new AppError(500, 'INTERNAL_ERROR', 'Could not create user');
  return toPublicUser(user);
}

export async function updateAgency(
  db: RentFlowDatabase,
  agencyId: string,
  patch: AgencyPatch,
): Promise<AgencyProfile> {
  const [existing] = await db
    .select()
    .from(agencies)
    .where(eq(agencies.id, agencyId))
    .limit(1);
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Agency not found');

  const name =
    patch.name === undefined
      ? existing.name
      : requiredText(patch.name, 'Agency name', 120);
  const slug =
    patch.slug === undefined
      ? existing.slug
      : await allocateSlug(db, name, patch.slug, agencyId);
  const logoUrl =
    existing.logoUrl && slug !== existing.slug
      ? logoPath(slug)
      : existing.logoUrl;

  try {
    const [updated] = await db
      .update(agencies)
      .set({
        name,
        slug,
        phone:
          patch.phone === undefined
            ? existing.phone
            : requiredText(patch.phone, 'Phone', 32),
        email:
          patch.email === undefined
            ? existing.email
            : requiredEmail(patch.email, 'Agency email'),
        address:
          patch.address === undefined
            ? existing.address
            : requiredText(patch.address, 'Address', 200),
        city:
          patch.city === undefined
            ? existing.city
            : requiredText(patch.city, 'City', 80),
        hours:
          patch.hours === undefined
            ? existing.hours
            : requiredText(patch.hours, 'Hours', 500),
        logoUrl,
      })
      .where(eq(agencies.id, agencyId))
      .returning();
    if (!updated) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not update agency');
    }
    return toProfile(updated);
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isUniqueViolation(error)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Could not update agency');
    }
    throw error;
  }
}

export async function saveAgencyLogo(
  db: RentFlowDatabase,
  store: ObjectStore,
  agencyId: string,
  image: Buffer,
): Promise<AgencyProfile> {
  const [existing] = await db
    .select()
    .from(agencies)
    .where(eq(agencies.id, agencyId))
    .limit(1);
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Agency not found');
  await writeStoredImage(store, 'agencies', agencyId, image);
  const [updated] = await db
    .update(agencies)
    .set({ logoUrl: logoPath(existing.slug) })
    .where(eq(agencies.id, agencyId))
    .returning();
  if (!updated) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Could not update agency');
  }
  return toProfile(updated);
}

export async function readAgencyLogo(
  db: RentFlowDatabase,
  store: ObjectStore,
  slug: string,
): Promise<{ body: Buffer; mime: string }> {
  const [row] = await db
    .select({
      id: agencies.id,
      logoUrl: agencies.logoUrl,
      status: agencies.status,
    })
    .from(agencies)
    .where(eq(agencies.slug, slug))
    .limit(1);
  if (!row?.logoUrl || row.status !== 'ACTIVE') {
    throw new AppError(404, 'NOT_FOUND', 'Logo not found');
  }
  const image = await findStoredImage(store, 'agencies', row.id);
  if (!image) throw new AppError(404, 'NOT_FOUND', 'Logo not found');
  return image;
}

export async function agencyIdBySlug(
  db: RentFlowDatabase,
  slug: string,
): Promise<string> {
  const [row] = await db
    .select({ id: agencies.id })
    .from(agencies)
    .where(eq(agencies.slug, slug))
    .limit(1);
  if (!row) throw new AppError(404, 'NOT_FOUND', 'Agency not found');
  return row.id;
}

export async function requireAgency(
  db: RentFlowDatabase,
  agencyId: string,
): Promise<void> {
  const [row] = await db
    .select({ id: agencies.id })
    .from(agencies)
    .where(eq(agencies.id, agencyId))
    .limit(1);
  if (!row) throw new AppError(404, 'NOT_FOUND', 'Agency not found');
}
