import { randomUUID } from 'node:crypto';
import {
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

const fleet = [
  {
    licensePlate: 'ABC123',
    brand: 'Toyota',
    model: 'Corolla',
    year: 2024,
    dailyRate: 4500,
    status: 'AVAILABLE',
  },
  {
    licensePlate: 'XYZ789',
    brand: 'Honda',
    model: 'Civic',
    year: 2023,
    dailyRate: 5200,
    status: 'AVAILABLE',
  },
  {
    licensePlate: 'MAIN01',
    brand: 'Ford',
    model: 'Transit',
    year: 2022,
    dailyRate: 8000,
    status: 'MAINTENANCE',
  },
] as const;

export async function seedDatabase(db: RentFlowDatabase): Promise<void> {
  const existingAdmin = db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, seedAdmin.email))
    .get();

  if (!existingAdmin) {
    db.insert(users)
      .values({
        id: randomUUID(),
        fullName: seedAdmin.fullName,
        email: seedAdmin.email,
        passwordHash: await hashPassword(seedAdmin.password),
        role: 'ADMIN',
        phone: null,
        createdAt: new Date().toISOString(),
      })
      .run();
  }

  const createdAt = new Date().toISOString();
  const categoryId = ensureSedanCategory(db, createdAt);
  for (const vehicle of fleet) {
    db.insert(vehicles)
      .values({
        id: randomUUID(),
        ...vehicle,
        categoryId,
        imageUrl: null,
        createdAt,
      })
      .onConflictDoNothing()
      .run();
  }
}

function ensureSedanCategory(db: RentFlowDatabase, createdAt: string): string {
  const existing = db
    .select({ id: vehicleCategories.id })
    .from(vehicleCategories)
    .where(eq(vehicleCategories.name, 'Sedan'))
    .get();
  if (existing) return existing.id;

  const id = randomUUID();
  db.insert(vehicleCategories)
    .values({
      id,
      name: 'Sedan',
      description: '',
      status: 'ACTIVE',
      createdAt,
    })
    .run();
  return id;
}

const isDirectRun = process.argv[1]?.includes('seed');

if (isDirectRun) {
  const { createDatabase, runMigrations } = await import('@rentflow/database');
  const { loadConfig } = await import('../config.js');
  const { loadEnvFile } = await import('../load-env.js');

  loadEnvFile();
  const config = loadConfig();
  const connection = createDatabase(config.databasePath);
  runMigrations(connection.db);
  await seedDatabase(connection.db);
  connection.close();
}
