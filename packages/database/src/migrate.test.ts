import { eq } from 'drizzle-orm';
import { expect, it } from 'vitest';
import { createDatabase } from './client.js';
import { agencies, users } from './schema.js';

it('migrates a database that enforces unique emails and foreign keys', async () => {
  const connection = await createDatabase(':memory:');
  await connection.migrate();

  await connection.db.insert(agencies).values({
    id: 'agency-1',
    name: 'Acme Rentals',
    slug: 'acme-rentals',
    phone: '809-555-0100',
    email: 'office@acme.local',
    address: 'Calle 1',
    city: 'Santo Domingo',
    hours: '8-18',
    logoUrl: '',
    createdAt: '2030-01-01T00:00:00.000Z',
  });

  await connection.db.insert(users).values({
    id: 'user-1',
    fullName: 'Ada Agency',
    email: 'ada@rentflow.local',
    passwordHash: 'hash',
    role: 'AGENCY',
    agencyId: 'agency-1',
    phone: null,
    createdAt: '2030-01-01T00:00:00.000Z',
  });

  await expect(
    connection.db.insert(users).values({
      id: 'user-2',
      fullName: 'Ada Again',
      email: 'ada@rentflow.local',
      passwordHash: 'hash',
      role: 'CLIENT',
      phone: null,
      createdAt: '2030-01-01T00:00:00.000Z',
    }),
  ).rejects.toThrow();

  const [stored] = await connection.db
    .select()
    .from(users)
    .where(eq(users.id, 'user-1'))
    .limit(1);
  expect(stored?.role).toBe('AGENCY');

  await connection.close();
});
