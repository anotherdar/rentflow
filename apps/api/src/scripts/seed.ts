import { randomUUID } from 'node:crypto';
import {
  rentalTerms,
  users,
  vehicleCategories,
  vehicles,
  type RentFlowDatabase,
} from '@rentflow/database';
import { eq } from 'drizzle-orm';
import { hashPassword } from '../security/password.js';

export const seedAdmin = {
  email: 'admin@rentflow.local',
  password: 'Admin123!',
  fullName: 'RentFlow Admin',
};

export const seedClient = {
  email: 'client@rentflow.local',
  password: 'Client123!',
  fullName: 'RentFlow Client',
};

const fleet = [
  {
    licensePlate: 'ABC123',
    brand: 'Toyota',
    model: 'Corolla',
    year: 2024,
    dailyRate: 4500,
    currency: 'USD',
    status: 'AVAILABLE',
  },
  {
    licensePlate: 'XYZ789',
    brand: 'Honda',
    model: 'Civic',
    year: 2023,
    dailyRate: 5200,
    currency: 'USD',
    status: 'AVAILABLE',
  },
  {
    licensePlate: 'MAIN01',
    brand: 'Ford',
    model: 'Transit',
    year: 2022,
    dailyRate: 8000,
    currency: 'USD',
    status: 'MAINTENANCE',
  },
] as const;

export async function seedDatabase(db: RentFlowDatabase): Promise<void> {
  const [existingAdmin] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, seedAdmin.email))
    .limit(1);

  if (!existingAdmin) {
    await db.insert(users).values({
      id: randomUUID(),
      fullName: seedAdmin.fullName,
      email: seedAdmin.email,
      passwordHash: await hashPassword(seedAdmin.password),
      role: 'ADMIN',
      phone: null,
      createdAt: new Date().toISOString(),
    });
  }

  const [existingClient] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, seedClient.email))
    .limit(1);

  if (!existingClient) {
    const createdAt = new Date().toISOString();
    await db.insert(users).values({
      id: randomUUID(),
      fullName: seedClient.fullName,
      email: seedClient.email,
      passwordHash: await hashPassword(seedClient.password),
      role: 'CLIENT',
      phone: null,
      privacyAcceptedAt: createdAt,
      createdAt,
    });
  }

  const createdAt = new Date().toISOString();
  await ensureRentalTerms(db, createdAt);
  const categoryId = await ensureSedanCategory(db, createdAt);
  for (const vehicle of fleet) {
    await db
      .insert(vehicles)
      .values({
        id: randomUUID(),
        ...vehicle,
        categoryId,
        imageUrl: null,
        createdAt,
      })
      .onConflictDoNothing();
  }
}

async function ensureRentalTerms(
  db: RentFlowDatabase,
  updatedAt: string,
): Promise<void> {
  const [existing] = await db
    .select({ id: rentalTerms.id })
    .from(rentalTerms)
    .where(eq(rentalTerms.id, 'default'))
    .limit(1);
  if (existing) return;

  await db.insert(rentalTerms).values({
    id: 'default',
    body: 'Incluye kilometraje ilimitado, cobertura básica (deducible de $500) y asistencia en carretera para {{dates}}.\n\nDevuelve el vehículo con al menos 20% de batería para evitar un cargo de $25.',
    updatedAt,
  });
}

async function ensureSedanCategory(
  db: RentFlowDatabase,
  createdAt: string,
): Promise<string> {
  const [existing] = await db
    .select({ id: vehicleCategories.id })
    .from(vehicleCategories)
    .where(eq(vehicleCategories.name, 'Sedan'))
    .limit(1);
  if (existing) return existing.id;

  const id = randomUUID();
  await db.insert(vehicleCategories).values({
    id,
    name: 'Sedan',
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
