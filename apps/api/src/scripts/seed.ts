import { randomUUID } from 'node:crypto';
import {
  agencies,
  agencyCampaigns,
  agencyPayments,
  rentalTerms,
  users,
  vehicleBoosts,
  vehicleCategories,
  vehicleDeals,
  vehicles,
  type RentFlowDatabase,
} from '@rentflow/database';
import { addUtcDays, periodEndInclusive, utcToday } from '@rentflow/shared';
import { and, eq } from 'drizzle-orm';
import { hashPassword } from '../security/password.js';
import { defaultRentalTermsBody } from '../modules/agencies/service.js';

export const seedAdmin = {
  email: 'admin@rentflow.local',
  password: 'Admin123!',
  fullName: 'RentFlow Admin',
};

export const seedSecondAgency = {
  email: 'norte@rentflow.local',
  password: 'Admin123!',
  fullName: 'Norte Admin',
};

export const seedClient = {
  email: 'client@rentflow.local',
  password: 'Client123!',
  fullName: 'RentFlow Client',
};

export const seedOwner = {
  email: 'owner@rentflow.local',
  password: 'Owner123!',
  fullName: 'RentFlow Owner',
};

const firstFleet = [
  {
    licensePlate: 'ABC123',
    brand: 'Toyota',
    model: 'Corolla',
    year: 2024,
    dailyRate: 4500,
    currency: 'USD' as const,
    status: 'AVAILABLE' as const,
  },
  {
    licensePlate: 'XYZ789',
    brand: 'Honda',
    model: 'Civic',
    year: 2023,
    dailyRate: 5200,
    currency: 'USD' as const,
    status: 'AVAILABLE' as const,
  },
  {
    licensePlate: 'MAIN01',
    brand: 'Ford',
    model: 'Transit',
    year: 2022,
    dailyRate: 8000,
    currency: 'USD' as const,
    status: 'MAINTENANCE' as const,
  },
];

const secondFleet = [
  {
    licensePlate: 'NOR001',
    brand: 'Kia',
    model: 'Rio',
    year: 2024,
    dailyRate: 3800,
    currency: 'USD' as const,
    status: 'AVAILABLE' as const,
  },
];

export async function seedDatabase(db: RentFlowDatabase): Promise<void> {
  const createdAt = new Date().toISOString();
  const firstAgencyId = await ensureAgency(db, {
    name: 'RentFlow',
    slug: 'rentflow',
    phone: '809-555-0100',
    email: 'office@rentflow.local',
    address: 'Calle Principal 1',
    city: 'Santo Domingo',
    hours: 'Lunes a sábado 8:00-18:00',
    createdAt,
  });
  const secondAgencyId = await ensureAgency(db, {
    name: 'Norte Rentals',
    slug: 'norte-rentals',
    phone: '809-555-0200',
    email: 'office@norte.local',
    address: 'Av. Independencia 20',
    city: 'Santiago',
    hours: 'Lunes a viernes 9:00-17:00',
    createdAt,
  });

  await ensurePrincipal(db, firstAgencyId, seedAdmin, createdAt);
  await ensurePrincipal(db, secondAgencyId, seedSecondAgency, createdAt);
  await ensureOwner(db, createdAt);
  await ensureClient(db, createdAt);
  await ensureRentalTerms(db, firstAgencyId, createdAt);
  await ensureRentalTerms(db, secondAgencyId, createdAt);

  const firstCategoryId = await ensureCategory(
    db,
    firstAgencyId,
    'Sedan',
    createdAt,
  );
  const secondCategoryId = await ensureCategory(
    db,
    secondAgencyId,
    'Sedan',
    createdAt,
  );
  for (const vehicle of firstFleet) {
    await db
      .insert(vehicles)
      .values({
        id: randomUUID(),
        agencyId: firstAgencyId,
        ...vehicle,
        categoryId: firstCategoryId,
        imageUrl: null,
        createdAt,
      })
      .onConflictDoNothing();
  }
  for (const vehicle of secondFleet) {
    await db
      .insert(vehicles)
      .values({
        id: randomUUID(),
        agencyId: secondAgencyId,
        ...vehicle,
        categoryId: secondCategoryId,
        imageUrl: null,
        createdAt,
      })
      .onConflictDoNothing();
  }

  await ensureFleetBilling(db, firstAgencyId, createdAt);
}

async function ensureAgency(
  db: RentFlowDatabase,
  input: {
    name: string;
    slug: string;
    phone: string;
    email: string;
    address: string;
    city: string;
    hours: string;
    createdAt: string;
  },
): Promise<string> {
  const [existing] = await db
    .select({ id: agencies.id })
    .from(agencies)
    .where(eq(agencies.slug, input.slug))
    .limit(1);
  if (existing) {
    await db
      .update(agencies)
      .set({
        name: input.name,
        phone: input.phone,
        email: input.email,
        address: input.address,
        city: input.city,
        hours: input.hours,
      })
      .where(eq(agencies.id, existing.id));
    return existing.id;
  }

  const id = randomUUID();
  await db.insert(agencies).values({
    id,
    name: input.name,
    slug: input.slug,
    phone: input.phone,
    email: input.email,
    address: input.address,
    city: input.city,
    hours: input.hours,
    logoUrl: '',
    createdAt: input.createdAt,
  });
  return id;
}

async function ensurePrincipal(
  db: RentFlowDatabase,
  agencyId: string,
  principal: { email: string; password: string; fullName: string },
  createdAt: string,
): Promise<void> {
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, principal.email))
    .limit(1);
  if (existing) {
    await db
      .update(users)
      .set({ role: 'AGENCY', agencyId })
      .where(eq(users.id, existing.id));
    return;
  }

  await db.insert(users).values({
    id: randomUUID(),
    fullName: principal.fullName,
    email: principal.email,
    passwordHash: await hashPassword(principal.password),
    role: 'AGENCY',
    agencyId,
    phone: null,
    privacyAcceptedAt: createdAt,
    createdAt,
  });
}

async function ensureOwner(
  db: RentFlowDatabase,
  createdAt: string,
): Promise<void> {
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, seedOwner.email))
    .limit(1);
  if (existing) {
    await db
      .update(users)
      .set({ role: 'OWNER', agencyId: null })
      .where(eq(users.id, existing.id));
    return;
  }

  await db.insert(users).values({
    id: randomUUID(),
    fullName: seedOwner.fullName,
    email: seedOwner.email,
    passwordHash: await hashPassword(seedOwner.password),
    role: 'OWNER',
    agencyId: null,
    phone: null,
    privacyAcceptedAt: createdAt,
    createdAt,
  });
}

async function ensureClient(
  db: RentFlowDatabase,
  createdAt: string,
): Promise<void> {
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, seedClient.email))
    .limit(1);
  if (existing) return;

  await db.insert(users).values({
    id: randomUUID(),
    fullName: seedClient.fullName,
    email: seedClient.email,
    passwordHash: await hashPassword(seedClient.password),
    role: 'CLIENT',
    agencyId: null,
    phone: null,
    privacyAcceptedAt: createdAt,
    createdAt,
  });
}

async function ensureRentalTerms(
  db: RentFlowDatabase,
  agencyId: string,
  updatedAt: string,
): Promise<void> {
  const [existing] = await db
    .select({ id: rentalTerms.id })
    .from(rentalTerms)
    .where(eq(rentalTerms.agencyId, agencyId))
    .limit(1);
  if (existing) return;

  await db.insert(rentalTerms).values({
    id: randomUUID(),
    agencyId,
    body: defaultRentalTermsBody,
    updatedAt,
  });
}

async function ensureFleetBilling(
  db: RentFlowDatabase,
  agencyId: string,
  createdAt: string,
): Promise<void> {
  const [agency] = await db
    .select({ plan: agencies.plan })
    .from(agencies)
    .where(eq(agencies.id, agencyId))
    .limit(1);
  if (!agency || agency.plan !== 'FREE') return;

  const [owner] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, seedOwner.email))
    .limit(1);
  const [car] = await db
    .select({ id: vehicles.id })
    .from(vehicles)
    .where(
      and(eq(vehicles.agencyId, agencyId), eq(vehicles.licensePlate, 'ABC123')),
    )
    .limit(1);
  if (!owner || !car) {
    throw new Error('Seed billing needs the owner and ABC123');
  }

  const today = utcToday();
  const endsAt = addUtcDays(today, 30);
  const planPaymentId = randomUUID();
  const boostPaymentId = randomUUID();
  const campaignPaymentId = randomUUID();

  await db.insert(agencyPayments).values([
    {
      id: planPaymentId,
      agencyId,
      amountCents: 10000,
      currency: 'DOP',
      kind: 'PLAN',
      paidAt: today,
      usedAt: today,
      recordedBy: owner.id,
      createdAt,
    },
    {
      id: boostPaymentId,
      agencyId,
      amountCents: 2000,
      currency: 'DOP',
      kind: 'BOOST',
      paidAt: today,
      usedAt: today,
      recordedBy: owner.id,
      createdAt,
    },
    {
      id: campaignPaymentId,
      agencyId,
      amountCents: 3000,
      currency: 'DOP',
      kind: 'CAMPAIGN',
      paidAt: today,
      usedAt: today,
      recordedBy: owner.id,
      createdAt,
    },
  ]);
  await db
    .update(agencies)
    .set({
      plan: 'FLEET',
      billingCycle: 'MONTHLY',
      planEndsAt: periodEndInclusive(today, 'MONTHLY'),
    })
    .where(eq(agencies.id, agencyId));
  await db.insert(vehicleBoosts).values({
    id: randomUUID(),
    agencyId,
    vehicleId: car.id,
    paymentId: boostPaymentId,
    startsAt: today,
    endsAt,
    createdAt,
  });
  await db.insert(vehicleDeals).values({
    id: randomUUID(),
    agencyId,
    vehicleId: car.id,
    percentOff: 10,
    startsAt: today,
    endsAt,
    createdAt,
  });
  await db.insert(agencyCampaigns).values({
    id: randomUUID(),
    agencyId,
    paymentId: campaignPaymentId,
    startsAt: today,
    endsAt,
    createdAt,
  });
}

async function ensureCategory(
  db: RentFlowDatabase,
  agencyId: string,
  name: string,
  createdAt: string,
): Promise<string> {
  const [existing] = await db
    .select({ id: vehicleCategories.id })
    .from(vehicleCategories)
    .where(eq(vehicleCategories.agencyId, agencyId))
    .limit(1);
  if (existing) return existing.id;

  const id = randomUUID();
  await db.insert(vehicleCategories).values({
    id,
    agencyId,
    name,
    description: '',
    status: 'ACTIVE',
    createdAt,
  });
  return id;
}

const isDirectRun = process.argv[1]?.includes('seed');

if (isDirectRun) {
  const { createDatabase } = await import('@rentflow/database');
  const { loadConfig } = await import('../config.js');
  const { loadEnvFile } = await import('../load-env.js');

  loadEnvFile();
  const config = loadConfig();
  const connection = await createDatabase(config.databaseUrl);
  await connection.migrate();
  await seedDatabase(connection.db);
  await connection.close();
}
