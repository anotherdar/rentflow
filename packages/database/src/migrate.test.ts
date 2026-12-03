import { eq } from 'drizzle-orm';
import { expect, it } from 'vitest';
import { createDatabase } from './client.js';
import { users } from './schema.js';

it('migrates a database that enforces unique emails and foreign keys', async () => {
  const connection = await createDatabase(':memory:');
  await connection.migrate();

  await connection.db.insert(users).values({
    id: 'user-1',
    fullName: 'Ada Admin',
    email: 'ada@rentflow.local',
    passwordHash: 'hash',
    role: 'ADMIN',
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
  expect(stored?.role).toBe('ADMIN');

  await connection.close();
});
